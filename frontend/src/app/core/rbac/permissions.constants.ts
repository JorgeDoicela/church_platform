export const PERMISSIONS = {
  identity: {
    usersRead: 'identity:users:read',
    usersManage: 'identity:users:manage',
    rolesManage: 'identity:roles:manage',
    ministriesManage: 'identity:ministries:manage'
  },
  communications: {
    projectsRead: 'communications:projects:read',
    projectsManage: 'communications:projects:manage',
    tasksRead: 'communications:tasks:read',
    tasksManage: 'communications:tasks:manage'
  },
  broadcasting: {
    livesRead: 'broadcasting:lives:read',
    livesManage: 'broadcasting:lives:manage',
    livesDelete: 'broadcasting:lives:delete',
    analyticsRead: 'broadcasting:analytics:read',
    analyticsRecordManual: 'broadcasting:analytics:record_manual',
    prayersRead: 'broadcasting:prayers:read',
    prayersManage: 'broadcasting:prayers:manage'
  },
  sermons: {
    catalogRead: 'sermons:catalog:read',
    catalogManage: 'sermons:catalog:manage',
    catalogDelete: 'sermons:catalog:delete'
  },
  schedules: {
    catalogRead: 'schedules:catalog:read',
    catalogManage: 'schedules:catalog:manage',
    catalogDelete: 'schedules:catalog:delete'
  },
  events: {
    catalogRead: 'events:catalog:read',
    catalogManage: 'events:catalog:manage',
    catalogDelete: 'events:catalog:delete'
  },
  donations: {
    catalogRead: 'donations:catalog:read',
    catalogManage: 'donations:catalog:manage',
    catalogDelete: 'donations:catalog:delete'
  },
  ministries: {
    catalogRead: 'ministries:catalog:read',
    catalogManage: 'ministries:catalog:manage',
    catalogDelete: 'ministries:catalog:delete'
  },
  pastoral: {
    guidesRead: 'pastoral:guides:read',
    guidesManage: 'pastoral:guides:manage',
    guidesDelete: 'pastoral:guides:delete',
    requestsRead: 'pastoral:requests:read',
    requestsManage: 'pastoral:requests:manage',
    requestsDelete: 'pastoral:requests:delete'
  }
} as const;
