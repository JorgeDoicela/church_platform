using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;

namespace ChurchPlatform.Domain.UnitTests.Communications;

public sealed class FeaturedQuoteTests
{
    [Fact]
    public void Create_WithValidData_NormalizesAndSetsActiveState()
    {
        var ministryId = Guid.NewGuid();
        var quote = FeaturedQuote.Create(
            ministryId,
            "  Gracia que preserva.  ",
            "  La misma gracia de Dios que nos trajo a Su presencia nos preserva hasta el final.  ",
            "  Enseñanza Dominical  ",
            isActive: true);

        Assert.Equal(ministryId, quote.MinistryId);
        Assert.Equal("Gracia que preserva.", quote.Heading);
        Assert.Equal("La misma gracia de Dios que nos trajo a Su presencia nos preserva hasta el final.", quote.QuoteText);
        Assert.Equal("Enseñanza Dominical", quote.Attribution);
        Assert.True(quote.IsActive);

        quote.Deactivate();
        Assert.False(quote.IsActive);

        quote.Activate();
        Assert.True(quote.IsActive);
    }

    [Theory]
    [InlineData("", "Texto valido", "Autor")]
    [InlineData("Titular", "", "Autor")]
    [InlineData("Titular", "Texto valido", "")]
    public void Create_WithMissingRequiredFields_ThrowsDomainException(
        string heading,
        string quoteText,
        string attribution)
    {
        Assert.Throws<DomainException>(() =>
            FeaturedQuote.Create(Guid.NewGuid(), heading, quoteText, attribution, isActive: true));
    }
}
