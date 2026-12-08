// This file is generated automatically, do NOT modify it.

declare namespace ApiTypes {
  export type DeepPartial<T> = {
    [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
  };

  export interface AddJudgeClientRequestDto {
    name: string;
    allowedHosts: string[];
  }
  export interface AddJudgeClientResponseDto {
    error?: "PERMISSION_DENIED";
    judgeClient?: ApiTypes.JudgeClientInfoDto;
  }
  export interface AddGalleryImageRequestDto {
    filename: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp" | "image/gif";
    width?: number;
    height?: number;
    uploadInfo: ApiTypes.FileUploadInfoDto;
  }
  export interface AddGalleryImageResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "FILE_TOO_LARGE"
      | "TOTAL_SIZE_TOO_LARGE"
      | "TOO_MANY_IMAGES"
      | "INVALID_IMAGE_TYPE"
      | "FILE_UUID_EXISTS"
      | "FILE_NOT_UPLOADED";
    signedUploadRequest?: ApiTypes.SignedFileUploadRequestDto;
    image?: ApiTypes.GalleryImageDto;
  }
  export interface AddProblemFileRequestDto {
    problemId: number;
    type: "TestData" | "AdditionalFile";
    filename: string;
    uploadInfo: ApiTypes.FileUploadInfoDto;
  }
  export interface AddProblemFileResponseDto {
    error?:
      | "NO_SUCH_PROBLEM"
      | "PERMISSION_DENIED"
      | "TOO_MANY_FILES"
      | "TOTAL_SIZE_TOO_LARGE"
      | "FILE_UUID_EXISTS"
      | "FILE_NOT_UPLOADED";
    signedUploadRequest?: ApiTypes.SignedFileUploadRequestDto;
  }
  export interface AddUserToGroupRequestDto {
    userId: number;
    groupId: number;
  }
  export interface AddUserToGroupResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "NO_SUCH_GROUP" | "USER_ALREADY_IN_GROUP";
  }
  export interface CancelSubmissionRequestDto {
    submissionId: number;
  }
  export interface CancelSubmissionResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "PERMISSION_DENIED";
  }
  export interface ChangeProblemTypeRequestDto {
    problemId: number;
    type: "Traditional" | "Interaction" | "SubmitAnswer";
  }
  export interface ChangeProblemTypeResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "PROBLEM_HAS_SUBMISSION";
  }
  export interface ChapterMetaDto {
    id: number;
    trainingId: number;
    title: string;
    description?: string;
    sortOrder: number;
    problemCount: number;
    acceptedProblemCount: number;
    sections?: ApiTypes.SectionMetaDto[];
  }
  export interface CheckAvailabilityResponseDto {
    usernameAvailable?: boolean;
    emailAvailable?: boolean;
  }
  export interface ContestMetaDto {
    id: number;
    title: string;
    subtitle: string;
    information: string;
    startTime: string; // date-time
    endTime: string; // date-time
    type: "noi" | "ioi" | "acm";
    isPublic: boolean;
    hideStatistics: boolean;
    groupId?: number;
    groupIds?: number[];
    holderId: number;
    problemIds: number[];
    adminIds: number[];
    rankingParams: {};
  }
  export interface ContestProblemDto {
    meta: ApiTypes.ProblemMetaDto;
    title: string;
    status?: string;
    score?: number;
    submissionId?: number;
    accepted?: boolean;
    unacceptedCount?: number;
    statistics: {
      attempt?: number;
      accepted?: number;
      partially?: number;
    };
  }
  export interface ContestRanklistRowDto {
    rank: number;
    user: ApiTypes.UserMetaDto;
    score: number;
    timeSpent: number;
    scoreDetails: {};
  }
  export interface CreateChapterDto {
    title: string;
    description?: string;
    trainingId: number;
    sortOrder: number;
  }
  export interface CreateDiscussionReplyRequestDto {
    discussionId: number;
    content: string;
    isPublic?: boolean;
  }
  export interface CreateDiscussionReplyResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
    reply?: ApiTypes.DiscussionReplyDto;
  }
  export interface CreateDiscussionRequestDto {
    problemId?: number;
    title: string;
    content: string;
    isPublic?: boolean;
  }
  export interface CreateDiscussionResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM";
    discussionId?: number;
  }
  export interface CreateGroupRequestDto {
    groupName: string;
  }
  export interface CreateGroupResponseDto {
    error?: "PERMISSION_DENIED" | "DUPLICATE_GROUP_NAME";
    groupId?: number;
  }
  export interface CreateProblemRequestDto {
    type: "Traditional" | "Interaction" | "SubmitAnswer";
    statement: ApiTypes.ProblemStatementDto;
  }
  export interface CreateProblemResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "NO_SUCH_PROBLEM_TAG"
      | "FAILED"
      | "INVALID_REMOTE_URL"
      | "REMOTE_SUBMIT_ANSWER_UNSUPPORTED";
    id?: number;
  }
  export interface CreateProblemTagRequestDto {
    localizedNames: ApiTypes.ProblemTagLocalizedNameDto[];
    color: string;
  }
  export interface CreateProblemTagResponseDto {
    error?: "PERMISSION_DENIED";
    id?: number;
  }
  export interface CreateSectionDto {
    title: string;
    description?: string;
    chapterId: number;
    sortOrder: number;
  }
  export interface CreateTrainingDto {
    title: string;
    description?: string;
    sortOrder: number;
  }
  export interface DeleteByIdRequestDto {
    id: number;
  }
  export interface DeleteDiscussionReplyRequestDto {
    discussionReplyId: number;
  }
  export interface DeleteDiscussionReplyResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION_REPLY";
  }
  export interface DeleteDiscussionRequestDto {
    discussionId: number;
  }
  export interface DeleteDiscussionResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
  }
  export interface DeleteGalleryImageRequestDto {
    id: number;
  }
  export interface DeleteGalleryImageResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_IMAGE";
  }
  export interface DeleteGroupRequestDto {
    groupId: number;
  }
  export interface DeleteGroupResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_GROUP";
  }
  export interface DeleteJudgeClientRequestDto {
    id: number;
  }
  export interface DeleteJudgeClientResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_JUDGE_CLIENT";
  }
  export interface DeleteProblemRequestDto {
    problemId: number;
  }
  export interface DeleteProblemResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM";
  }
  export interface DeleteProblemTagRequestDto {
    id: number;
  }
  export interface DeleteProblemTagResponseDto {
    error?: "NO_SUCH_PROBLEM_TAG" | "PERMISSION_DENIED";
  }
  export interface DeleteSubmissionRequestDto {
    submissionId: number;
  }
  export interface DeleteSubmissionResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "PERMISSION_DENIED";
  }
  export interface DiscussionDto {
    meta: ApiTypes.DiscussionMetaDto;
    content: string;
    problem?: ApiTypes.GetDiscussionAndRepliesResponseProblemDto;
    publisher: ApiTypes.UserMetaDto;
    reactions: ApiTypes.DiscussionOrReplyReactionsDto;
    permissions: ("View" | "Modify" | "ManagePermission" | "ManagePublicness" | "Delete")[];
  }
  export interface DiscussionGroupPermissionDto {
    group: ApiTypes.GroupMetaDto;
    permissionLevel: 1 | 2;
  }
  export interface DiscussionMetaDto {
    id: number;
    title: string;
    publishTime: string; // date-time
    editTime: string; // date-time
    sortTime: string; // date-time
    replyCount: number;
    isPublic: boolean;
    publisherId: number;
    problemId?: number;
  }
  export interface DiscussionOrReplyReactionsDto {
    count: {};
    currentUserReactions: string[];
  }
  export interface DiscussionPermissionsDto {
    userPermissions: ApiTypes.DiscussionUserPermissionDto[];
    groupPermissions: ApiTypes.DiscussionGroupPermissionDto[];
  }
  export interface DiscussionReplyDto {
    id: number;
    content: string;
    publishTime: string; // date-time
    editTime: string; // date-time
    isPublic: boolean;
    publisher: ApiTypes.UserMetaDto;
    reactions: ApiTypes.DiscussionOrReplyReactionsDto;
    /**
     * ManagePermission is not valid for replies.
     */
    permissions: ("View" | "Modify" | "ManagePermission" | "ManagePublicness" | "Delete")[];
  }
  export interface DiscussionUserPermissionDto {
    user: ApiTypes.UserMetaDto;
    permissionLevel: 1 | 2;
  }
  export interface DownloadProblemFilesRequestDto {
    problemId: number;
    contestId?: number;
    contestProblemIndex?: number;
    type: "TestData" | "AdditionalFile";
    filenameList: string[];
  }
  export interface DownloadProblemFilesResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "DAILY_DOWNLOAD_LIMIT_EXCEEDED";
    downloadInfo?: ApiTypes.ProblemFileDownloadInfoDto[];
    remainingTestdataDownloads?: number;
  }
  export interface DownloadSubmissionFileRequestDto {
    submissionId: number;
    filename: string;
  }
  export interface DownloadSubmissionFileResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "NO_SUCH_FILE" | "PERMISSION_DENIED";
    url?: string;
  }
  export interface FileUploadInfoDto {
    uuid?: string;
    size: number;
  }
  export interface GetAllProblemTagsOfAllLocalesResponseDto {
    error?: "PERMISSION_DENIED";
    tags?: ApiTypes.ProblemTagWithAllLocalesDto[];
  }
  export interface GetAllProblemTagsRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface GetAllProblemTagsResponseDto {
    tags: ApiTypes.LocalizedProblemTagDto[];
  }
  export interface GetChapterByIdDto {
    id: number;
  }
  export interface GetContestProblemRequestDto {
    contestId: number;
    pid: number;
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface GetContestProblemResponseDto {
    error?: "NO_SUCH_CONTEST" | "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "CONTEST_NOT_STARTED";
    contest?: ApiTypes.ContestMetaDto;
    pid?: number;
    problem?: ApiTypes.GetProblemResponseDto;
    problems?: ApiTypes.ContestProblemDto[];
    permissions: {
      manageContest?: boolean;
      running?: boolean;
      ended?: boolean;
      canGoToProblemSet?: boolean;
      canSubmit?: boolean;
      submissionState?: "not_started" | "official" | "cooldown" | "post_contest";
      postContestOpensAt?: string; // date-time
    };
  }
  export interface GetContestRanklistRequestDto {
    contestId: number;
    locale: "en_US" | "zh_CN" | "ja_JP";
    ranklistScope?: "official" | "combined";
  }
  export interface GetContestRanklistResponseDto {
    error?: "NO_SUCH_CONTEST" | "PERMISSION_DENIED";
    meta?: ApiTypes.ContestMetaDto;
    problems?: ApiTypes.ContestProblemDto[];
    rows?: ApiTypes.ContestRanklistRowDto[];
    ranklistScope?: "official" | "combined";
    officialRanklistStatus?: "review" | "settling" | "finalized";
    officialRanklistReviewEndsAt?: string; // date-time
  }
  export interface GetContestRequestDto {
    contestId: number;
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface GetContestResponseDto {
    error?: "NO_SUCH_CONTEST" | "PERMISSION_DENIED";
    meta?: ApiTypes.ContestMetaDto;
    holder?: ApiTypes.UserMetaDto;
    group?: ApiTypes.GroupMetaDto;
    groups?: ApiTypes.GroupMetaDto[];
    activeParticipants?: ApiTypes.UserMetaDto[];
    admins?: ApiTypes.UserMetaDto[];
    problems?: ApiTypes.ContestProblemDto[];
    permissions: {
      manage?: boolean;
      viewRanklist?: boolean;
      viewStatistics?: boolean;
      unveiled?: boolean;
      canSubmit?: boolean;
      canViewSubmissions?: boolean;
      canJoin?: boolean;
      canCancelRegistration?: boolean;
      withdrawn?: boolean;
      submissionState?: "not_started" | "official" | "cooldown" | "post_contest";
      postContestOpensAt?: string; // date-time
    };
  }
  export interface GetDiscussionAndRepliesRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    discussionId: number;
    /**
     * `HeadTail` is for the first query of a discussion page while `IdRange` is for loading the ramaining.
     */
    queryRepliesType?: "HeadTail" | "IdRange";
    getDiscussion?: boolean;
    /**
     * Only valid for `type` = `HeadTail`.
     */
    headTakeCount?: number;
    /**
     * Only valid for `type` = `HeadTail`.
     */
    tailTakeCount?: number;
    /**
     * Only valid for `type` = `IdRange`.
     */
    beforeId?: number;
    /**
     * Only valid for `type` = `IdRange`.
     */
    afterId?: number;
    /**
     * Only valid for `type` = `IdRange`.
     */
    idRangeTakeCount?: number;
  }
  export interface GetDiscussionAndRepliesResponseDto {
    error?: "NO_SUCH_DISCUSSION" | "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    discussion?: ApiTypes.DiscussionDto;
    /**
     * Only valid for `type` = `HeadTail`.
     */
    repliesHead?: ApiTypes.DiscussionReplyDto[];
    /**
     * Only valid for `type` = `HeadTail`.
     */
    repliesTail?: ApiTypes.DiscussionReplyDto[];
    /**
     * Only valid for `type` = `HeadTail`.
     */
    repliesTotalCount?: number;
    /**
     * Only valid for `type` = `IdRange`.
     */
    repliesInRange?: ApiTypes.DiscussionReplyDto[];
    /**
     * Only valid for `type` = `IdRange`.
     */
    repliesCountInRange?: number;
    permissionCreateNewDiscussion?: boolean;
  }
  export interface GetDiscussionAndRepliesResponseProblemDto {
    meta: ApiTypes.ProblemMetaDto;
    title: string;
    titleLocale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface GetDiscussionPermissionsRequestDto {
    id: number;
  }
  export interface GetDiscussionPermissionsResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
    permissions?: ApiTypes.DiscussionPermissionsDto;
    haveManagePermissionsPermission?: boolean;
  }
  export interface GetGalleryQuotaResponseDto {
    error?: "PERMISSION_DENIED";
    quota?: ApiTypes.GalleryQuotaDto;
  }
  export interface GetGroupListResponseDto {
    groups: ApiTypes.GroupMetaDto[];
    groupsWithAdminPermission: number[];
  }
  export interface GetGroupMemberListRequestDto {
    groupId: number;
  }
  export interface GetGroupMemberListResponseDto {
    error?: "NO_SUCH_GROUP" | "PERMISSION_DENIED";
    memberList?: ApiTypes.GetGroupMemberListResponseItem[];
  }
  export interface GetGroupMemberListResponseItem {
    userMeta: ApiTypes.UserMetaDto;
    isGroupAdmin: boolean;
  }
  export interface GetGroupMetaResponseDto {
    error?: "NO_SUCH_GROUP";
    groupMeta?: ApiTypes.GroupMetaDto;
  }
  export interface GetHomepageResponseDto {
    notice: string;
    noticeLocale: "en_US" | "zh_CN" | "ja_JP";
    annnouncements: ApiTypes.DiscussionMetaDto[];
    annnouncementsLocale: "en_US" | "zh_CN" | "ja_JP";
    hitokoto?: ApiTypes.HomepageSettingsHitokoto;
    countdown?: ApiTypes.HomepageSettingsCountdown;
    friendLinks?: ApiTypes.HomepageSettingsFriendLinks;
    topUsers: ApiTypes.UserMetaDto[];
    latestUpdatedProblems: ApiTypes.GetHomepageResponseProblemDto[];
    reviewSummary?: ApiTypes.GetHomepageResponseReviewSummaryDto;
  }
  export interface GetHomepageResponseProblemDto {
    meta: ApiTypes.ProblemMetaDto;
    title: string;
    submission: ApiTypes.SubmissionBasicMetaDto;
  }
  export interface GetHomepageResponseReviewSummaryDto {
    pendingCount: number;
    overdueCount: number;
    items: ApiTypes.ProblemReviewMetaDto[];
  }
  export interface GetHomepageSettingsResponseDto {
    error?: "PERMISSION_DENIED";
    settings?: ApiTypes.HomepageSettings;
    annnouncementDiscussions?: ApiTypes.DiscussionMetaDto[];
  }
  export interface GetProblemRequestDto {
    id?: number;
    displayId?: number;
    owner?: boolean;
    localizedContentsOfLocale?: "en_US" | "zh_CN" | "ja_JP";
    localizedContentsTitleOnly?: boolean;
    localizedContentsOfAllLocales?: boolean;
    tagsOfLocale?: "en_US" | "zh_CN" | "ja_JP";
    tagsOfAllLocales?: boolean;
    samples?: boolean;
    judgeInfo?: boolean;
    judgeInfoToBePreprocessed?: boolean;
    testData?: boolean;
    additionalFiles?: boolean;
    statistics?: boolean;
    discussionCount?: boolean;
    permissionOfCurrentUser?: boolean;
    permissions?: boolean;
    lastSubmissionAndLastAcceptedSubmission?: boolean;
  }
  export interface GetProblemResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM";
    meta?: ApiTypes.ProblemMetaDto;
    owner?: ApiTypes.UserMetaDto;
    localizedContentsOfLocale?: ApiTypes.ProblemLocalizedContentDto;
    localizedContentsOfAllLocales?: ApiTypes.ProblemLocalizedContentDto[];
    tagsOfLocale?: ApiTypes.LocalizedProblemTagDto[];
    tagsOfAllLocales?: ApiTypes.ProblemTagWithAllLocalesDto[];
    samples?: ApiTypes.ProblemSampleDataMemberDto[];
    judgeInfo?: {};
    submittable?: boolean;
    hackEnabled?: boolean;
    testData?: ApiTypes.ProblemFileDto[];
    additionalFiles?: ApiTypes.ProblemFileDto[];
    discussionCount?: number;
    permissionOfCurrentUser?: ("View" | "Modify" | "ManagePermission" | "ManagePublicness" | "Delete")[];
    permissions?: ApiTypes.ProblemPermissionsDto;
    lastSubmission?: ApiTypes.ProblemLastSubmissionDto;
  }
  export interface GetProblemTagDetailRequestDto {
    id: number;
  }
  export interface GetProblemTagDetailResponseDto {
    error?: "NO_SUCH_PROBLEM_TAG";
    id?: number;
    color?: string;
    localizedNames?: ApiTypes.ProblemTagLocalizedNameDto[];
  }
  export interface GetSectionByIdDto {
    id: number;
    locale: "en_US" | "zh_CN" | "ja_JP";
    titleOnly?: boolean;
  }
  export interface GetSectionByIdResponseDto {
    id: number;
    chapterId: number;
    title: string;
    description?: string;
    sortOrder: number;
    problemCount: number;
    acceptedProblemCount: number;
    problems: ApiTypes.SectionProblemDto[];
  }
  export interface GetSessionInfoResponseDto {
    userMeta?: ApiTypes.UserMetaDto;
    joinedGroupsCount?: number;
    userPrivileges?: (
      | "EditHomepage"
      | "ManageUser"
      | "ManageUserGroup"
      | "ManageProblem"
      | "ManageContest"
      | "ManageDiscussion"
      | "SkipRecaptcha"
    )[];
    userPreference?: ApiTypes.UserPreferenceDto;
    activeGroupContests?: ApiTypes.ContestMetaDto[];
    contestRestrictionRefreshAfterMs?: number;
    serverPreference: ApiTypes.PreferenceConfig;
    serverVersion: ApiTypes.ServerVersionDto;
  }
  export interface GetSitePreferenceResponseDto {
    error?: "PERMISSION_DENIED";
    preference?: ApiTypes.PreferenceConfig;
  }
  export interface GetSubmissionDetailRequestDto {
    submissionId: string;
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface GetSubmissionDetailResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "PERMISSION_DENIED";
    meta?: ApiTypes.SubmissionMetaDto;
    content?: {};
    progress?: {};
    progressSubscriptionKey?: string;
    permissionRejudge?: boolean;
    permissionCancel?: boolean;
    permissionSetPublic?: boolean;
    permissionDelete?: boolean;
  }
  export interface GetTrainingRequestDto {
    id: number;
  }
  export interface GetInactiveUserListRequestDto {
    skipCount: number;
    takeCount: number;
  }
  export interface GetInactiveUserListResponseDto {
    error?: "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    users?: ApiTypes.InactiveUserDto[];
    count?: number;
  }
  export interface GetUserDetailRequestDto {
    userId?: number;
    username?: string;
    timezone: string;
    now: string;
  }
  export interface GetUserDetailResponseDto {
    error?: "NO_SUCH_USER";
    meta?: ApiTypes.UserMetaDto;
    information?: ApiTypes.UserInformationDto;
    submissionCountPerDay?: number[];
    rank?: number;
    hasPrivilege?: boolean;
  }
  export interface GetUserListRequestDto {
    sortBy: "acceptedProblemCount" | "rating";
    skipCount: number;
    takeCount: number;
  }
  export interface GetUserListResponseDto {
    error?: "TAKE_TOO_MANY";
    userMetas?: ApiTypes.UserListItemDto[];
    count?: number;
  }
  export interface GetUserMetaRequestDto {
    userId?: number;
    username?: string;
    getPrivileges?: boolean;
  }
  export interface GetUserMetaResponseDto {
    error?: "NO_SUCH_USER";
    meta?: ApiTypes.UserMetaDto;
    privileges?: (
      | "EditHomepage"
      | "ManageUser"
      | "ManageUserGroup"
      | "ManageProblem"
      | "ManageContest"
      | "ManageDiscussion"
      | "SkipRecaptcha"
    )[];
  }
  export interface GetUserPreferenceRequestDto {
    userId?: number;
    username?: string;
  }
  export interface GetUserPreferenceResponseDto {
    error?: "NO_SUCH_USER" | "PERMISSION_DENIED";
    meta?: ApiTypes.UserMetaDto;
    preference?: ApiTypes.UserPreferenceDto;
  }
  export interface GetUserProfileRequestDto {
    userId?: number;
    username?: string;
  }
  export interface GetUserProfileResponseDto {
    error?: "NO_SUCH_USER" | "PERMISSION_DENIED";
    meta?: ApiTypes.UserMetaDto;
    publicEmail?: boolean;
    avatarInfo?: string;
    information?: ApiTypes.UserInformationDto;
  }
  export interface GetUserSecuritySettingsRequestDto {
    userId?: number;
    username?: string;
  }
  export interface GetUserSecuritySettingsResponseDto {
    error?: "NO_SUCH_USER" | "PERMISSION_DENIED";
    meta?: ApiTypes.UserMetaDto;
  }
  export interface GroupMetaDto {
    id: number;
    name: string;
    memberCount: number;
  }
  export interface GalleryImageDto {
    id: number;
    publicId: string;
    filename: string;
    mimeType: string;
    size: number;
    width?: number;
    height?: number;
    createdAt: string; // date-time
    downloadUrl?: string;
  }
  export interface GalleryQuotaDto {
    acceptedProblemCount: number;
    usedSize: number;
    quotaSize: number;
    imageCount: number;
    maxImageCount: number;
    maxImageSize: number;
  }
  export interface HeaderParameters {
    "maintaince-key": ApiTypes.Parameters.MaintainceKey;
  }
  export interface HomepageSettings {
    notice: ApiTypes.HomepageSettingsNotice;
    annnouncements: ApiTypes.HomepageSettingsAnnouncements;
    hitokoto: ApiTypes.HomepageSettingsHitokoto;
    countdown: ApiTypes.HomepageSettingsCountdown;
    friendLinks: ApiTypes.HomepageSettingsFriendLinks;
  }
  export interface HomepageSettingsAnnouncements {
    items: {};
  }
  export interface HomepageSettingsCountdown {
    enabled: boolean;
    items: {};
  }
  export interface HomepageSettingsFriendLinks {
    enabled: boolean;
    links: {};
  }
  export interface HomepageSettingsHitokoto {
    enabled: boolean;
    apiUrl: string;
    customTitle: string;
  }
  export interface HomepageSettingsNotice {
    enabled: boolean;
    contents: {};
  }
  export interface JudgeClientInfoDto {
    id: number;
    name: string;
    key: string;
    allowedHosts: string[];
    online: boolean;
    systemInfo?: {};
  }
  export interface ListJudgeClientsResponseDto {
    judgeClients: ApiTypes.JudgeClientInfoDto[];
    hasManagePermission: boolean;
  }
  export interface ListGalleryImagesResponseDto {
    error?: "PERMISSION_DENIED";
    images?: ApiTypes.GalleryImageDto[];
    totalCount?: number;
    quota?: ApiTypes.GalleryQuotaDto;
  }
  export interface ListGalleryImagesRequestDto {
    skipCount: number;
    takeCount: number;
  }
  export interface ActiveUserDto {
    user: ApiTypes.UserMetaDto;
    lastAccessTime: number;
  }
  export interface ListActiveUsersRequestDto {
    sinceTime?: number;
    takeCount?: number;
  }
  export interface ListActiveUsersResponseDto {
    error?: "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    users?: ApiTypes.ActiveUserDto[];
  }
  export interface ListUserSessionsRequestDto {
    userId?: number;
    username?: string;
  }
  export interface ListUserSessionsResponseDto {
    error?: "PERMISSION_DENIED";
    sessions?: ApiTypes.UserSessionDto[];
    /**
     * Only available when querying the current user
     */
    currentSessionId?: number;
  }
  export interface LocalizedProblemTagDto {
    id: number;
    name: string;
    color: string;
    nameLocale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface LoginRequestDto {
    /**
     * A SYZOJ 2 username is allowed to check if a user is not migrated.
     */
    username?: string;
    email?: string;
    password: string;
  }
  export interface LoginResponseDto {
    error?: "ALREADY_LOGGEDIN" | "NO_SUCH_USER" | "WRONG_PASSWORD" | "ACCOUNT_INACTIVE" | "USER_NOT_MIGRATED";
    token?: string;
    username?: string;
  }
  export interface MigrateUserRequestDto {
    email?: string;
    oldUsername?: string;
    oldPassword: string;
    newUsername?: string;
    newPassword: string;
  }
  export interface MigrateUserResponseDto {
    error?:
      | "ALREADY_LOGGEDIN"
      | "NO_SUCH_USER"
      | "WRONG_PASSWORD"
      | "ACCOUNT_INACTIVE"
      | "ALREADY_MIGRATED"
      | "DUPLICATE_USERNAME";
    token?: string;
  }
  namespace Parameters {
    export type Email = string;
    export type GroupId = string;
    export type Jsonp = string;
    export type Locale = "en_US" | "zh_CN" | "ja_JP";
    export type MaintainceKey = string;
    export type Query = string;
    export type Token = string;
    export type Username = string;
    export type Wildcard = "Start" | "End" | "Both";
  }
  export interface PreferenceConfig {
    siteName: string;
    security: ApiTypes.PreferenceConfigSecurity;
    pagination: ApiTypes.PreferenceConfigPagination;
    misc: ApiTypes.PreferenceConfigMisc;
  }
  export interface PreferenceConfigMisc {
    appLogo: string;
    appLogoForTheme: {};
    googleAnalyticsId: string;
    plausibleApiEndpoint: string;
    gravatarCdn: string;
    redirectLegacyUrls: boolean;
    legacyContestsEntryUrl: boolean;
    homepageUserListOnMainView: boolean;
    sortUserByRating: boolean;
    renderMarkdownInUserBio: boolean;
    discussionReactionEmojis: string[];
    discussionReactionAllowCustomEmojis: boolean;
  }
  export interface PreferenceConfigPagination {
    homepageUserList: number;
    homepageProblemList: number;
    problemSet: number;
    searchProblemsPreview: number;
    submissions: number;
    submissionStatistics: number;
    userList: number;
    userAuditLogs: number;
    discussions: number;
    searchDiscussionsPreview: number;
    discussionReplies: number;
    discussionRepliesHead: number;
    discussionRepliesMore: number;
  }
  export interface PreferenceConfigSecurity {
    recaptchaEnabled: boolean;
    recaptchaKey: string;
    requireEmailVerification: boolean;
    allowRegister: boolean;
    allowUserChangeUsername: boolean;
    allowEveryoneCreateProblem: boolean;
    allowNonPrivilegedUserEditPublicProblem: boolean;
    allowOwnerManageProblemPermission: boolean;
    allowOwnerDeleteProblem: boolean;
    discussionDefaultPublic: boolean;
    discussionReplyDefaultPublic: boolean;
    allowEveryoneCreateDiscussion: boolean;
    hideSubmissionTestcaseDetailsForNormalUsers: boolean;
    otherSubmissionCodeMinAcceptedProblems: number;
  }
  export interface ProblemContentSectionDto {
    sectionTitle: string;
    type: "Text" | "Sample";
    sampleId?: number;
    text?: string;
  }
  export interface ProblemFileDownloadInfoDto {
    filename: string;
    downloadUrl: string;
  }
  export interface ProblemFileDto {
    uuid: string;
    filename: string;
    size?: number;
  }
  export interface ProblemGroupPermissionDto {
    group: ApiTypes.GroupMetaDto;
    permissionLevel: 1 | 2;
  }
  export interface ProblemLastSubmissionDto {
    lastSubmission?: ApiTypes.SubmissionBasicMetaDto;
    lastSubmissionContent?: {};
    lastAcceptedSubmission?: ApiTypes.SubmissionBasicMetaDto;
  }
  export interface ProblemLocalizedContentDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    title: string;
    contentSections: ApiTypes.ProblemContentSectionDto[];
  }
  export interface ProblemMetaDto {
    id: number;
    displayId?: number;
    type: "Traditional" | "Interaction" | "SubmitAnswer";
    isPublic: boolean;
    publicTime: string; // date-time
    ownerId: number;
    locales: ("en_US" | "zh_CN" | "ja_JP")[];
    submissionCount?: number;
    acceptedSubmissionCount?: number;
  }
  export interface CurrentProblemReviewDto {
    reviewNumber: number;
    totalReviewCount: number;
    availableAt: string; // date-time
    dueAt: string; // date-time
    overdue: boolean;
    overdueDays: number;
  }
  export interface GetProblemReviewRequestDto {
    problemId: number;
  }
  export interface GetProblemReviewResponseDto {
    review?: ApiTypes.CurrentProblemReviewDto;
  }
  export interface ProblemReviewMetaDto {
    problem: ApiTypes.ProblemMetaDto;
    title: string;
    contestId?: number;
    contestProblemIndex?: number;
    reviewNumber: number;
    totalReviewCount: number;
    availableAt: string; // date-time
    dueAt: string; // date-time
    overdue: boolean;
    overdueDays: number;
  }
  export interface QueryProblemReviewsRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    skipCount: number;
    takeCount: number;
  }
  export interface QueryProblemReviewsResponseDto {
    enabled: boolean;
    count: number;
    overdueCount: number;
    result: ApiTypes.ProblemReviewMetaDto[];
  }
  export interface ProblemPermissionsDto {
    userPermissions: ApiTypes.ProblemUserPermissionDto[];
    groupPermissions: ApiTypes.ProblemGroupPermissionDto[];
  }
  export interface ProblemSampleDataMemberDto {
    inputData: string;
    outputData: string;
  }
  export interface ProblemStatementDto {
    localizedContents: ApiTypes.ProblemLocalizedContentDto[];
    samples: ApiTypes.ProblemSampleDataMemberDto[];
    problemTagIds: number[];
  }
  export interface ProblemTagLocalizedNameDto {
    name: string;
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface ProblemTagWithAllLocalesDto {
    id?: number;
    color?: string;
    localizedNames?: ApiTypes.ProblemTagLocalizedNameDto[];
  }
  export interface ProblemUserPermissionDto {
    user: ApiTypes.UserMetaDto;
    permissionLevel: 1 | 2;
  }
  export interface QueryAuditLogsRequestDto {
    userId?: number;
    username?: string;
    /**
     * The query string for action field, will be matching as prefix.
     */
    actionQuery?: string;
    ip?: string;
    firstObjectId?: number;
    secondObjectId?: number;
    locale: "en_US" | "zh_CN" | "ja_JP";
    skipCount: number;
    takeCount: number;
  }
  export interface QueryAuditLogsResponseDto {
    error?: "NO_SUCH_USER" | "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    results?: ApiTypes.QueryAuditLogsResponseItemDto[];
    count?: number;
  }
  export interface QueryAuditLogsResponseItemDto {
    user: ApiTypes.UserMetaDto;
    ip: string;
    ipLocation: string;
    time: string; // date-time
    action: string;
    firstObjectType?: "User" | "Group" | "Problem" | "ProblemTag" | "Submission" | "Discussion" | "DiscussionReply";
    firstObjectId?: number;
    firstObject?: {};
    secondObjectType?: "User" | "Group" | "Problem" | "ProblemTag" | "Submission" | "Discussion" | "DiscussionReply";
    secondObjectId?: number;
    secondObject?: {};
    details?: {};
  }
  export interface QueryChapterByTrainingIdDto {
    trainingId: number;
  }
  export interface QueryContestsByProblemIdDto {
    problemId: number;
  }
  export interface QueryContestsByProblemIdResponseDto {
    references: ApiTypes.ProblemReferencedContestDto[];
  }
  export interface QueryContestsRequestDto {
    skipCount: number;
    takeCount: number;
    nonpublic?: boolean;
  }
  export interface QueryContestsResponseDto {
    error?: "PERMISSION_DENIED";
    count?: number;
    result?: ApiTypes.ContestMetaDto[];
    permissions: {
      createContest?: boolean;
      filterNonpublic?: boolean;
    };
  }
  export interface QueryDiscussionsRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    keyword?: string;
    /**
     * `null` for global. `-1` for ALL problems.
     */
    problemId?: number;
    publisherId?: number;
    nonpublic?: boolean;
    /**
     * Pass true to return discussion title only. For a preview in search bar.
     */
    titleOnly?: boolean;
    skipCount: number;
    takeCount: number;
  }
  export interface QueryDiscussionsResponseDiscussionDto {
    meta: ApiTypes.DiscussionMetaDto;
    problem?: ApiTypes.QueryDiscussionsResponseProblemDto;
    publisher: ApiTypes.UserMetaDto;
  }
  export interface QueryDiscussionsResponseDto {
    error?: "TAKE_TOO_MANY" | "NO_SUCH_PROBLEM" | "NO_SUCH_USER" | "PERMISSION_DENIED";
    discussions?: ApiTypes.QueryDiscussionsResponseDiscussionDto[];
    permissions?: ApiTypes.QueryDiscussionsResponsePermissionDto;
    count?: number;
    filterPublisher?: ApiTypes.UserMetaDto;
    filterProblem?: ApiTypes.QueryDiscussionsResponseProblemDto;
  }
  export interface QueryDiscussionsResponsePermissionDto {
    createDiscussion?: boolean;
    filterNonpublic?: boolean;
  }
  export interface QueryDiscussionsResponseProblemDto {
    meta: ApiTypes.ProblemMetaDto;
    title: string;
    titleLocale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface QueryParameters {
    locale: ApiTypes.Parameters.Locale;
  }
  export interface QueryProblemSetRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    keyword?: string;
    /**
     * The result item by ID may NOT be included in the count.
     */
    keywordMatchesId?: boolean;
    tagIds?: number[];
    ownerId?: number;
    nonpublic?: boolean;
    /**
     * Pass true to return problem title only. For a preview in search bar.
     */
    titleOnly?: boolean;
    skipCount: number;
    takeCount: number;
  }
  export interface QueryProblemSetResponseDto {
    error?: "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    result?: ApiTypes.QueryProblemSetResponseItemDto[];
    count?: number;
    filterTags?: ApiTypes.LocalizedProblemTagDto[];
    filterOwner?: ApiTypes.UserMetaDto;
    permissions?: ApiTypes.QueryProblemSetResponsePermissionDto;
  }
  export interface QueryProblemSetResponseItemDto {
    meta: ApiTypes.ProblemMetaDto;
    title: string;
    tags?: ApiTypes.LocalizedProblemTagDto[];
    resultLocale?: "en_US" | "zh_CN" | "ja_JP";
    submission?: ApiTypes.SubmissionBasicMetaDto;
  }
  export interface QueryProblemSetResponsePermissionDto {
    createProblem?: boolean;
    manageTags?: boolean;
    filterByOwner?: boolean;
    filterNonpublic?: boolean;
  }
  export interface ProblemReferencedContestDto {
    contestId: number;
    contestTitle: string;
  }
  export interface ProblemReferencedSectionDto {
    trainingId: number;
    trainingTitle: string;
    chapterId: number;
    chapterTitle: string;
    sectionId: number;
    sectionTitle: string;
    sortOrder: number;
  }
  export interface QuerySectionByChapterIdDto {
    chapterId: number;
  }
  export interface QuerySectionGroupRanklistDto {
    sectionId: number;
    groupId?: number;
  }
  export interface QuerySectionGroupRanklistResponseDto {
    sectionId: number;
    groupId?: number;
    groups: ApiTypes.GroupMetaDto[];
    memberCount: number;
    problemCount: number;
    result: ApiTypes.SectionGroupRanklistItemDto[];
  }
  export interface QuerySectionsByProblemIdDto {
    problemId: number;
  }
  export interface QuerySectionsByProblemIdResponseDto {
    references: ApiTypes.ProblemReferencedSectionDto[];
  }
  export interface QuerySubmissionRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    problemId: number;
    problemDisplayId: number;
    contestId: number;
    contestProblemIndex: number;
    submitter: string;
    codeLanguage: string;
    status:
      | "Pending"
      | "ConfigurationError"
      | "SystemError"
      | "Canceled"
      | "CompilationError"
      | "FileError"
      | "RuntimeError"
      | "TimeLimitExceeded"
      | "MemoryLimitExceeded"
      | "OutputLimitExceeded"
      | "PartiallyCorrect"
      | "WrongAnswer"
      | "Accepted"
      | "JudgementFailed";
    minId: number;
    maxId: number;
    takeCount: number;
  }
  export interface QuerySubmissionResponseDto {
    permissionViewOthers?: boolean;
    error?: "NO_SUCH_PROBLEM" | "NO_SUCH_USER" | "NO_SUCH_CONTEST" | "PERMISSION_DENIED";
    submissions?: ApiTypes.SubmissionMetaDto[];
    hasSmallerId?: boolean;
    hasLargerId?: boolean;
    progressSubscriptionKey?: string;
  }
  export interface QuerySubmissionStatisticsRequestDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    problemId?: number;
    problemDisplayId?: number;
    statisticsType: "Fastest" | "MinMemory" | "MinAnswerSize" | "Earliest";
    skipCount: number;
    takeCount: number;
  }
  export interface QuerySubmissionStatisticsResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "TAKE_TOO_MANY";
    submissions?: ApiTypes.SubmissionMetaDto[];
    count?: number;
    scores?: number[];
  }
  export interface QueryTrainingSetResponseDto {
    result: ApiTypes.QueryTrainingSetResponseItemDto[];
    count: number;
  }
  export interface QueryTrainingSetResponseItemDto {
    id: number;
    title: string;
    description?: string;
    sortOrder: number;
    problemCount: number;
    acceptedProblemCount: number;
  }
  export interface QueryTrainingRanklistDto {
    trainingId: number;
    skipCount: number;
    takeCount: number;
  }
  export interface TrainingRanklistItemDto {
    rank: number;
    user: ApiTypes.UserMetaDto;
    acceptedProblemCount: number;
    lastSubmissionTime: string;
  }
  export interface QueryTrainingRanklistResponseDto {
    error?: "TAKE_TOO_MANY";
    trainingId?: number;
    problemCount?: number;
    count?: number;
    result?: ApiTypes.TrainingRanklistItemDto[];
  }
  export interface QueryUserMigrationInfoRequestDto {
    email?: string;
    oldUsername?: string;
  }
  export interface QueryUserMigrationInfoResponseDto {
    error?: "ALREADY_LOGGEDIN" | "NO_SUCH_USER";
    migrated?: boolean;
    usernameMustChange?: boolean;
  }
  export interface RegisterRequestDto {
    username: string;
    email: string;
    emailVerificationCode?: string;
    nickname: string;
    password: string;
  }
  export interface RegisterResponseDto {
    error?:
      | "ALREADY_LOGGEDIN"
      | "REGISTER_DISABLED"
      | "DUPLICATE_USERNAME"
      | "DUPLICATE_EMAIL"
      | "INVALID_EMAIL_VERIFICATION_CODE";
    token?: string;
    pendingActivation?: boolean;
  }
  export interface RejudgeSubmissionRequestDto {
    submissionId: number;
  }
  export interface RejudgeSubmissionResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "PERMISSION_DENIED";
  }
  export interface RemoveProblemFilesRequestDto {
    problemId: number;
    type: "TestData" | "AdditionalFile";
    filenames: string[];
  }
  export interface RemoveProblemFilesResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED";
  }
  export interface RemoveUserFromGroupRequestDto {
    userId: number;
    groupId: number;
  }
  export interface RemoveUserFromGroupResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "NO_SUCH_USER"
      | "NO_SUCH_GROUP"
      | "USER_NOT_IN_GROUP"
      | "GROUP_ADMIN_CAN_NOT_BE_REMOVED";
  }
  export interface RenameGroupRequestDto {
    groupId: number;
    name: string;
  }
  export interface RenameGroupResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_GROUP" | "DUPLICATE_GROUP_NAME";
  }
  export interface RenameProblemFileRequestDto {
    problemId: number;
    type: "TestData" | "AdditionalFile";
    filename: string;
    newFilename: string;
  }
  export interface RenameProblemFileResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "NO_SUCH_FILE";
  }
  export interface ReorderChaptersDto {
    trainingId: number;
    items: ApiTypes.ReorderItemDto[];
  }
  export interface ReorderItemDto {
    id: number;
    sortOrder: number;
  }
  export interface ReorderSectionsDto {
    chapterId: number;
    items: ApiTypes.ReorderItemDto[];
  }
  export interface ReorderTrainingsDto {
    items: ApiTypes.ReorderItemDto[];
  }
  export type RequestBody = ApiTypes.QuerySectionGroupRanklistDto;
  export interface ResetJudgeClientKeyRequestDto {
    id: number;
  }
  export interface ResetJudgeClientKeyResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_JUDGE_CLIENT";
    key?: string;
  }
  export interface ResetPasswordRequestDto {
    email: string;
    emailVerificationCode?: string;
    newPassword: string;
  }
  export interface ResetPasswordResponseDto {
    error?: "ALREADY_LOGGEDIN" | "NO_SUCH_USER" | "INVALID_EMAIL_VERIFICATION_CODE";
    token?: string;
    pendingActivation?: boolean;
  }
  namespace Responses {
    export type $200 = ApiTypes.SectionMetaDto[];
    export type $201 = ApiTypes.QuerySectionGroupRanklistResponseDto;
  }
  export interface RevokeUserSessionRequestDto {
    userId: number;
    /**
     * Falsy to revoke ALL sessions of the user (except the current session, if the user is current user)
     */
    sessionId?: number;
  }
  export interface RevokeUserSessionResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER";
  }
  export interface SaveContestParticipationRequestDto {
    contestId: number;
    action: "join" | "cancel" | "withdraw";
    userId?: number;
  }
  export interface SaveContestParticipationResponseDto {
    error?: "NO_SUCH_CONTEST" | "PERMISSION_DENIED" | "REGISTRATION_CLOSED" | "SCHEDULE_CONFLICT" | "NOT_REGISTERED";
  }
  export interface SaveContestRequestDto {
    contestId?: number;
    title: string;
    subtitle: string;
    information: string;
    startTime: string;
    endTime: string;
    type: "noi" | "ioi" | "acm";
    isPublic: boolean;
    hideStatistics: boolean;
    groupId?: number;
    groupIds?: number[];
    problemIds: number[];
    adminIds: number[];
    rankingParams: {};
  }
  export interface SaveContestResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "NO_SUCH_CONTEST"
      | "EMPTY_TITLE"
      | "INVALID_TIME_RANGE"
      | "NO_SUCH_PROBLEM"
      | "GROUP_REQUIRED"
      | "NO_SUCH_GROUP"
      | "NO_SUCH_USER"
      | "SCHEDULE_CONFLICT";
    contestId?: number;
  }
  export interface SearchGroupResponseDto {
    groupMetas: ApiTypes.GroupMetaDto[];
  }
  export interface SearchUserResponseDto {
    userMetas: ApiTypes.UserMetaDto[];
  }
  export interface SectionGroupRanklistItemDto {
    rank: number;
    user: ApiTypes.UserMetaDto;
    acceptedProblemCount: number;
    acceptedProblemIds: number[];
    submissions: ApiTypes.SectionGroupRanklistProblemSubmissionDto[];
  }
  export interface SectionGroupRanklistProblemSubmissionDto {
    problemId: number;
    submissionId: number;
    status:
      | "Accepted"
      | "PartiallyCorrect"
      | "WrongAnswer"
      | "RuntimeError"
      | "TimeLimitExceeded"
      | "MemoryLimitExceeded"
      | "CompilationError"
      | "FileError"
      | "OutputLimitExceeded"
      | "JudgementFailed"
      | "ConfigurationError"
      | "SystemError"
      | "Canceled"
      | "Pending";
    canView: boolean;
  }
  export interface SectionMetaDto {
    id: number;
    chapterId: number;
    title: string;
    description?: string;
    sortOrder: number;
    problemCount: number;
    acceptedProblemCount: number;
  }
  export interface SectionProblemDto extends ApiTypes.QueryProblemSetResponseItemDto {
    category: "Example" | "Exercise";
    sortOrder: number;
  }
  export interface SendEmailVerificationCodeRequestDto {
    email: string;
    type: "Register" | "ChangeEmail" | "ResetPassword";
    locale: "en_US" | "zh_CN" | "ja_JP";
  }
  export interface SendEmailVerificationCodeResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "DUPLICATE_EMAIL"
      | "NO_SUCH_USER"
      | "ALREADY_LOGGEDIN"
      | "FAILED_TO_SEND"
      | "RATE_LIMITED";
    errorMessage?: string;
  }
  export interface ServerVersionDto {
    hash: string;
    date: string;
  }
  export interface SetCurrentTrainingDto {
    trainingId?: number | null;
  }
  export interface SetCurrentTrainingResponseDto {
    success: boolean;
    currentTrainingId?: number | null;
  }
  export interface SetDiscussionPermissionsRequestDto {
    discussionId: number;
    userPermissions: ApiTypes.SetDiscussionPermissionsRequestUserPermissionDto[];
    groupPermissions: ApiTypes.SetDiscussionPermissionsRequestGroupPermissionDto[];
  }
  export interface SetDiscussionPermissionsRequestGroupPermissionDto {
    groupId: number;
    permissionLevel: 1 | 2;
  }
  export interface SetDiscussionPermissionsRequestUserPermissionDto {
    userId: number;
    permissionLevel: 1 | 2;
  }
  export interface SetDiscussionPermissionsResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION" | "NO_SUCH_USER" | "NO_SUCH_GROUP";
    errorObjectId?: number;
  }
  export interface SetDiscussionPublicRequestDto {
    discussionId: number;
    isPublic: boolean;
  }
  export interface SetDiscussionPublicResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
  }
  export interface SetDiscussionReplyPublicRequestDto {
    discussionReplyId: number;
    isPublic: boolean;
  }
  export interface SetDiscussionReplyPublicResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION_REPLY";
  }
  export interface SetGroupAdminRequestDto {
    userId: number;
    groupId: number;
    isGroupAdmin: boolean;
  }
  export interface SetGroupAdminResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "NO_SUCH_GROUP" | "USER_NOT_IN_GROUP";
  }
  export interface SetProblemDisplayIdRequestDto {
    problemId: number;
    displayId: number;
  }
  export interface SetProblemDisplayIdResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM" | "DUPLICATE_DISPLAY_ID" | "PUBLIC_PROBLEM_MUST_HAVE_DISPLAY_ID";
  }
  export interface SetProblemPermissionsRequestDto {
    problemId: number;
    userPermissions: ApiTypes.SetProblemPermissionsRequestUserPermissionDto[];
    groupPermissions: ApiTypes.SetProblemPermissionsRequestGroupPermissionDto[];
  }
  export interface SetProblemPermissionsRequestGroupPermissionDto {
    groupId: number;
    permissionLevel: 1 | 2;
  }
  export interface SetProblemPermissionsRequestUserPermissionDto {
    userId: number;
    permissionLevel: 1 | 2;
  }
  export interface SetProblemPermissionsResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM" | "NO_SUCH_USER" | "NO_SUCH_GROUP";
    errorObjectId?: number;
  }
  export interface SetProblemPublicRequestDto {
    problemId: number;
    isPublic: boolean;
  }
  export interface SetProblemPublicResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM" | "NO_DISPLAY_ID";
  }
  export interface SetSectionProblemItemDto {
    problemId: number;
    category: "Example" | "Exercise";
    sortOrder: number;
  }
  export interface SetSectionProblemsDto {
    sectionId: number;
    problems: ApiTypes.SetSectionProblemItemDto[];
  }
  export interface SetSectionProblemsResponseDto {
    success: boolean;
  }
  export interface SetSubmissionPublicRequestDto {
    submissionId: number;
    isPublic: boolean;
  }
  export interface SetSubmissionPublicResponseDto {
    error?: "NO_SUCH_SUBMISSION" | "PERMISSION_DENIED";
  }
  export interface SetUserActiveStatusRequestDto {
    userId: number;
    isActive: boolean;
  }
  export interface SetUserActiveStatusResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "CANNOT_DEACTIVATE_SELF";
    meta?: ApiTypes.UserMetaDto;
  }
  export interface SetUserPrivilegesRequestDto {
    userId: number;
    privileges: (
      | "EditHomepage"
      | "ManageUser"
      | "ManageUserGroup"
      | "ManageProblem"
      | "ManageContest"
      | "ManageDiscussion"
      | "SkipRecaptcha"
    )[];
  }
  export interface SetUserPrivilegesResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "FAILED";
  }
  export interface SignedFileUploadRequestDto {
    uuid: string;
    method: "POST" | "PUT";
    url: string;
    extraFormData?: {};
    fileFieldName?: string;
  }
  export interface SubmissionBasicMetaDto {
    id: number;
    isPublic: boolean;
    contestId?: number;
    contestProblemIndex?: number;
    contestPhase?: "official" | "post_contest";
    codeLanguage: string;
    answerSize: number;
    score: number;
    status:
      | "Pending"
      | "ConfigurationError"
      | "SystemError"
      | "Canceled"
      | "CompilationError"
      | "FileError"
      | "RuntimeError"
      | "TimeLimitExceeded"
      | "MemoryLimitExceeded"
      | "OutputLimitExceeded"
      | "PartiallyCorrect"
      | "WrongAnswer"
      | "Accepted"
      | "JudgementFailed";
    submitTime: string; // date-time
    timeUsed: number;
    memoryUsed: number;
  }
  export interface SubmissionMetaDto {
    id: number;
    isPublic: boolean;
    contestId?: number;
    contestProblemIndex?: number;
    contestPhase?: "official" | "post_contest";
    codeLanguage: string;
    answerSize: number;
    score: number;
    status:
      | "Pending"
      | "ConfigurationError"
      | "SystemError"
      | "Canceled"
      | "CompilationError"
      | "FileError"
      | "RuntimeError"
      | "TimeLimitExceeded"
      | "MemoryLimitExceeded"
      | "OutputLimitExceeded"
      | "PartiallyCorrect"
      | "WrongAnswer"
      | "Accepted"
      | "JudgementFailed";
    submitTime: string; // date-time
    timeUsed: number;
    memoryUsed: number;
    problem: ApiTypes.ProblemMetaDto;
    problemTitle: string;
    submitter: ApiTypes.UserMetaDto;
    progressType?: "Preparing" | "Compiling" | "Running" | "Finished";
  }
  export interface SubmitRequestDto {
    problemId: number;
    contestId?: number;
    contestProblemIndex?: number;
    content: {};
    uploadInfo?: ApiTypes.FileUploadInfoDto;
  }
  export interface SubmitResponseDto {
    error?:
      | "PERMISSION_DENIED"
      | "NO_SUCH_PROBLEM"
      | "NO_SUCH_CONTEST"
      | "CONTEST_NOT_RUNNING"
      | "POST_CONTEST_SUBMISSION_NOT_OPEN"
      | "FILE_TOO_LARGE"
      | "FILE_UUID_EXISTS"
      | "FILE_NOT_UPLOADED";
    submissionId?: number;
    signedUploadRequest?: ApiTypes.SignedFileUploadRequestDto;
  }
  export interface ToggleReactionRequestDto {
    type: "Discussion" | "DiscussionReply";
    id: number;
    emoji: string;
    reaction: boolean;
  }
  export interface ToggleReactionResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION" | "NO_SUCH_DISCUSSION_REPLY" | "INVALID_EMOJI";
  }
  export interface TrainingMetaDto {
    id: number;
    title: string;
    description?: string;
    sortOrder: number;
    problemCount: number;
    acceptedProblemCount: number;
    chapters?: ApiTypes.ChapterMetaDto[];
  }
  export interface UpdateChapterDto {
    id: number;
    title?: string;
    description?: string;
    sortOrder?: number;
    trainingId?: number;
  }
  export interface UpdateDiscussionReplyRequestDto {
    discussionReplyId: number;
    content: string;
  }
  export interface UpdateDiscussionReplyResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION_REPLY";
    editTime?: string; // date-time
  }
  export interface UpdateDiscussionRequestDto {
    discussionId: number;
    title: string;
    content: string;
  }
  export interface UpdateDiscussionResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
  }
  export interface UpdateHomepageSettingsRequestDto {
    settings: ApiTypes.HomepageSettings;
  }
  export interface UpdateHomepageSettingsResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_DISCUSSION";
    errorDiscussionId?: number;
  }
  export interface UpdateSitePreferenceRequestDto {
    preference?: ApiTypes.DeepPartial<ApiTypes.PreferenceConfig>;
  }
  export interface UpdateSitePreferenceResponseDto {
    error?: "PERMISSION_DENIED";
    preference?: ApiTypes.PreferenceConfig;
  }
  export interface UpdateProblemJudgeInfoRequestDto {
    problemId: number;
    judgeInfo: {};
    submittable: boolean;
  }
  export interface UpdateProblemJudgeInfoResponseDto {
    error?: "NO_SUCH_PROBLEM" | "PERMISSION_DENIED" | "INVALID_JUDGE_INFO";
    judgeInfoError?: string[];
  }
  export interface UpdateProblemRequestUpdatingLocalizedContentDto {
    locale: "en_US" | "zh_CN" | "ja_JP";
    title: string;
    contentSections: ApiTypes.ProblemContentSectionDto[];
  }
  export interface UpdateProblemStatementRequestDto {
    problemId: number;
    localizedContents: ApiTypes.UpdateProblemRequestUpdatingLocalizedContentDto[];
    samples: ApiTypes.ProblemSampleDataMemberDto[];
    problemTagIds: number[];
  }
  export interface UpdateProblemStatementResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_PROBLEM" | "NO_SUCH_PROBLEM_TAG" | "FAILED";
  }
  export interface UpdateProblemTagRequestDto {
    id: number;
    localizedNames: ApiTypes.ProblemTagLocalizedNameDto[];
    color: string;
  }
  export interface UpdateProblemTagResponseDto {
    error?: "NO_SUCH_PROBLEM_TAG" | "PERMISSION_DENIED";
  }
  export interface UpdateSectionDto {
    id: number;
    title?: string;
    description?: string;
    sortOrder?: number;
    chapterId?: number;
  }
  export interface UpdateTrainingDto {
    id: number;
    title?: string;
    description?: string;
    sortOrder?: number;
  }
  export interface UpdateUserPasswordRequestDto {
    userId: number;
    oldPassword?: string;
    password: string;
  }
  export interface UpdateUserPasswordResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "WRONG_OLD_PASSWORD";
  }
  export interface UpdateUserPreferenceRequestDto {
    userId: number;
    preference: ApiTypes.UserPreferenceDto;
  }
  export interface UpdateUserPreferenceResponseDto {
    error?: "NO_SUCH_USER" | "PERMISSION_DENIED";
  }
  export interface UpdateUserProfileRequestDto {
    userId: number;
    username?: string;
    email?: string;
    publicEmail: boolean;
    avatarInfo: string;
    nickname: string;
    bio: string;
    information: ApiTypes.UserInformationDto;
  }
  export interface UpdateUserProfileResponseDto {
    error?: "PERMISSION_DENIED" | "NO_SUCH_USER" | "DUPLICATE_USERNAME" | "DUPLICATE_EMAIL";
  }
  export interface UpdateUserSelfEmailRequestDto {
    email: string;
    emailVerificationCode?: string;
  }
  export interface UpdateUserSelfEmailResponseDto {
    error?: "PERMISSION_DENIED" | "DUPLICATE_EMAIL" | "INVALID_EMAIL_VERIFICATION_CODE";
  }
  export interface UserAvatarDto {
    type: "gravatar" | "github" | "qq";
    key: string;
  }
  export interface UserInformationDto {
    organization: string;
    location: string;
    url: string;
    telegram: string;
    qq: string;
    github: string;
  }
  export interface InactiveUserDto {
    id: number;
    username: string;
    nickname: string;
    email: string;
    registrationTime: string; // date-time
  }
  export interface UserListItemDto {
    id: number;
    username: string;
    email: string;
    nickname: string;
    bio: string;
    avatar: ApiTypes.UserAvatarDto;
    isAdmin: boolean;
    isActive: boolean;
    acceptedProblemCount: number;
    submissionCount: number;
    rating: number;
    registrationTime: string; // date-time
    currentTrainingId?: number | null;
    successfulHackCount?: number;
  }
  export interface UserMetaDto {
    id: number;
    username: string;
    email: string;
    nickname: string;
    bio: string;
    avatar: ApiTypes.UserAvatarDto;
    isAdmin: boolean;
    isActive: boolean;
    acceptedProblemCount: number;
    submissionCount: number;
    rating: number;
    registrationTime: string; // date-time
    currentTrainingId?: number | null;
  }
  export interface UserPreferenceCodeDto {
    defaultLanguage?: string;
    defaultCompileAndRunOptions?: {};
  }
  export interface UserPreferenceCodeFormatterDto {
    disableByDefault?: boolean;
    options?: string;
  }
  export interface UserPreferenceProblemReviewDto {
    enabled: boolean;
    schedule: ApiTypes.UserPreferenceProblemReviewScheduleItemDto[];
  }
  export interface UserPreferenceProblemReviewScheduleItemDto {
    availableAfterDays: number;
    overdueAfterDays: number;
  }
  export interface UserPreferenceDto {
    problemReview?: ApiTypes.UserPreferenceProblemReviewDto;
    locale?: ApiTypes.UserPreferenceLocaleDto;
    theme?: string;
    font?: ApiTypes.UserPreferenceFontDto;
    codeFormatter?: ApiTypes.UserPreferenceCodeFormatterDto;
    code?: ApiTypes.UserPreferenceCodeDto;
  }
  export interface UserPreferenceFontDto {
    contentFontFace?: string;
    codeFontFace?: string;
    codeFontSize?: number;
    codeLineHeight?: number;
    codeFontLigatures?: boolean;
    markdownEditorFont?: "content" | "code";
  }
  export interface UserPreferenceLocaleDto {
    system?: "en_US" | "zh_CN" | "ja_JP";
    content?: "en_US" | "zh_CN" | "ja_JP";
    hideUnavailableMessage?: boolean;
  }
  export interface UserSessionDto {
    sessionId: number;
    loginIp: string;
    loginIpLocation: string;
    userAgent: string;
    loginTime: number;
    expiresAt: number;
    lastAccessTime: number;
  }
}
