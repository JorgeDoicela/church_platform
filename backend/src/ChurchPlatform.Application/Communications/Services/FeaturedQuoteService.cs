using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Communications.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Application.Communications.Services;

public interface IFeaturedQuoteService
{
    Task<Result<PublicFeaturedQuoteDto?>> GetActivePublicAsync(CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<FeaturedQuoteDto>>> ListByMinistryAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<Result<FeaturedQuoteDto>> GetByIdAsync(Guid ministryId, Guid quoteId, CancellationToken cancellationToken = default);
    Task<Result<FeaturedQuoteDto>> CreateAsync(Guid ministryId, CreateFeaturedQuoteRequest request, CancellationToken cancellationToken = default);
    Task<Result<FeaturedQuoteDto>> UpdateAsync(Guid ministryId, Guid quoteId, UpdateFeaturedQuoteRequest request, CancellationToken cancellationToken = default);
    Task<Result<FeaturedQuoteDto>> ActivateAsync(Guid ministryId, Guid quoteId, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, Guid quoteId, CancellationToken cancellationToken = default);
}

public sealed class FeaturedQuoteService(
    IFeaturedQuoteRepository quoteRepository,
    IMinistryRepository ministryRepository,
    IUnitOfWork unitOfWork) : IFeaturedQuoteService
{
    public async Task<Result<PublicFeaturedQuoteDto?>> GetActivePublicAsync(CancellationToken cancellationToken = default)
    {
        var active = await quoteRepository.GetActivePublicAsync(cancellationToken);
        if (active is null)
        {
            return Result.Success<PublicFeaturedQuoteDto?>(null);
        }

        return Result.Success<PublicFeaturedQuoteDto?>(new PublicFeaturedQuoteDto(
            active.Id,
            active.Heading,
            active.QuoteText,
            active.Attribution,
            active.UpdatedAtUtc ?? active.CreatedAtUtc));
    }

    public async Task<Result<IReadOnlyList<FeaturedQuoteDto>>> ListByMinistryAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<IReadOnlyList<FeaturedQuoteDto>>(
                Error.NotFound("Ministry.NotFound", "Ministerio no encontrado."));
        }

        var items = await quoteRepository.ListByMinistryAsync(ministryId, cancellationToken);
        IReadOnlyList<FeaturedQuoteDto> dtos = items.Select(ToDto).ToList();
        return Result.Success(dtos);
    }

    public async Task<Result<FeaturedQuoteDto>> GetByIdAsync(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var quote = await quoteRepository.GetByIdAsync(quoteId, cancellationToken);
        if (quote is null || quote.MinistryId != ministryId)
        {
            return Result.Failure<FeaturedQuoteDto>(
                Error.NotFound("FeaturedQuotes.NotFound", "Frase destacada no encontrada."));
        }

        return Result.Success(ToDto(quote));
    }

    public async Task<Result<FeaturedQuoteDto>> CreateAsync(
        Guid ministryId,
        CreateFeaturedQuoteRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Result.Failure<FeaturedQuoteDto>(
                Error.NotFound("Ministry.NotFound", "Ministerio no encontrado."));
        }

        try
        {
            var quote = FeaturedQuote.Create(
                ministryId,
                request.Heading,
                request.QuoteText,
                request.Attribution,
                request.IsActive);

            await unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                if (quote.IsActive)
                {
                    await quoteRepository.DeactivateAllByMinistryAsync(ministryId, null, ct);
                }

                await quoteRepository.AddAsync(quote, ct);
                await unitOfWork.SaveChangesAsync(ct);
            }, cancellationToken);

            return Result.Success(ToDto(quote));
        }
        catch (DomainException ex)
        {
            return Result.Failure<FeaturedQuoteDto>(Error.Validation(ex.Code, ex.Message));
        }
    }

    public async Task<Result<FeaturedQuoteDto>> UpdateAsync(
        Guid ministryId,
        Guid quoteId,
        UpdateFeaturedQuoteRequest request,
        CancellationToken cancellationToken = default)
    {
        var quote = await quoteRepository.GetByIdAsync(quoteId, cancellationToken);
        if (quote is null || quote.MinistryId != ministryId)
        {
            return Result.Failure<FeaturedQuoteDto>(
                Error.NotFound("FeaturedQuotes.NotFound", "Frase destacada no encontrada."));
        }

        try
        {
            await unitOfWork.ExecuteInTransactionAsync(async ct =>
            {
                if (request.IsActive)
                {
                    await quoteRepository.DeactivateAllByMinistryAsync(ministryId, quote.Id, ct);
                }

                quote.Update(request.Heading, request.QuoteText, request.Attribution, request.IsActive);
                await unitOfWork.SaveChangesAsync(ct);
            }, cancellationToken);

            return Result.Success(ToDto(quote));
        }
        catch (DomainException ex)
        {
            return Result.Failure<FeaturedQuoteDto>(Error.Validation(ex.Code, ex.Message));
        }
    }

    public async Task<Result<FeaturedQuoteDto>> ActivateAsync(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var quote = await quoteRepository.GetByIdAsync(quoteId, cancellationToken);
        if (quote is null || quote.MinistryId != ministryId)
        {
            return Result.Failure<FeaturedQuoteDto>(
                Error.NotFound("FeaturedQuotes.NotFound", "Frase destacada no encontrada."));
        }

        await unitOfWork.ExecuteInTransactionAsync(async ct =>
        {
            await quoteRepository.DeactivateAllByMinistryAsync(ministryId, quote.Id, ct);
            quote.Activate();
            await unitOfWork.SaveChangesAsync(ct);
        }, cancellationToken);

        return Result.Success(ToDto(quote));
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid quoteId,
        CancellationToken cancellationToken = default)
    {
        var quote = await quoteRepository.GetByIdAsync(quoteId, cancellationToken);
        if (quote is null || quote.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("FeaturedQuotes.NotFound", "Frase destacada no encontrada."));
        }

        quoteRepository.Remove(quote);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    private static FeaturedQuoteDto ToDto(FeaturedQuote quote) => new(
        quote.Id,
        quote.MinistryId,
        quote.Heading,
        quote.QuoteText,
        quote.Attribution,
        quote.IsActive,
        quote.CreatedAtUtc,
        quote.UpdatedAtUtc);
}
