"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // src/core.ts
  var core_exports = {};
  __export(core_exports, {
    ABOUT_URL: () => ABOUT_URL,
    ADS_NOTE: () => ADS_NOTE,
    AD_STEPS: () => AD_STEPS,
    AT_DATA_URL: () => AT_DATA_URL,
    AT_SUPPLEMENT: () => AT_SUPPLEMENT,
    BOXOFFICE_INFO_URL: () => BOXOFFICE_INFO_URL,
    BOXOFFICE_URL: () => BOXOFFICE_URL,
    BOXOFFICE_WEEKS_URL: () => BOXOFFICE_WEEKS_URL,
    BOXOFFICE_YEARS_URL: () => BOXOFFICE_YEARS_URL,
    BOX_COUNTRY_NOTE: () => BOX_COUNTRY_NOTE,
    BOX_PAGE: () => BOX_PAGE,
    BOX_RELEASE_URL: () => BOX_RELEASE_URL,
    CAST_URL: () => CAST_URL,
    CHAINS: () => CHAINS,
    CINEMA_APPS: () => CINEMA_APPS,
    CINEMA_MOVED: () => CINEMA_MOVED,
    CITY_ORDER: () => CITY_ORDER,
    COMMUNITY_API: () => COMMUNITY_API,
    COMMUNITY_MIN: () => COMMUNITY_MIN,
    COMMUNITY_SUMMARY_URL: () => COMMUNITY_SUMMARY_URL,
    DATA_FLOWS: () => DATA_FLOWS,
    ESLITE_AT: () => ESLITE_AT,
    EXTRA: () => EXTRA,
    FACE_ERR: () => FACE_ERR,
    FAV_MAX: () => FAV_MAX,
    FEEDBACK_CATS: () => FEEDBACK_CATS,
    FEEDBACK_MAX: () => FEEDBACK_MAX,
    FEEDBACK_MORE: () => FEEDBACK_MORE,
    FEEDBACK_STATUS: () => FEEDBACK_STATUS,
    FESTIVAL_INDEX_URL: () => FESTIVAL_INDEX_URL,
    FESTIVAL_URL: () => FESTIVAL_URL,
    FORMATS: () => FORMATS,
    GENRES: () => GENRES,
    GENRE_INTERACTIVE: () => GENRE_INTERACTIVE,
    GENRE_LIST: () => GENRE_LIST,
    GENRE_NONE: () => GENRE_NONE,
    GIFT_HALLS: () => GIFT_HALLS,
    GIFT_KINDS: () => GIFT_KINDS,
    GIFT_SIZES: () => GIFT_SIZES,
    GIFT_SIZE_CUSTOM: () => GIFT_SIZE_CUSTOM,
    IMDB_FEW: () => IMDB_FEW,
    INDIE: () => INDIE,
    INTRO_NOW_URL: () => INTRO_NOW_URL,
    INVITE_CODE: () => INVITE_CODE,
    LIST_FILMS: () => LIST_FILMS,
    LIST_MAX: () => LIST_MAX,
    LUX_AT: () => LUX_AT,
    MAC_STATE: () => MAC_STATE,
    MAPS_LABEL: () => MAPS_LABEL,
    META_APP_URL: () => META_APP_URL,
    META_URL: () => META_URL,
    NOTE_FOLD_AT: () => NOTE_FOLD_AT,
    NOTE_LINES: () => NOTE_LINES,
    NOTE_MAX: () => NOTE_MAX,
    NOTE_PLACEHOLDER: () => NOTE_PLACEHOLDER,
    NOTE_RULES: () => NOTE_RULES,
    NOTIFY_KINDS: () => NOTIFY_KINDS,
    NOTIFY_PRE_STEPS: () => NOTIFY_PRE_STEPS,
    OFFICIAL_FIRST: () => OFFICIAL_FIRST,
    OFFICIAL_URL: () => OFFICIAL_URL,
    OFFLINE: () => OFFLINE,
    OS_CHOICES: () => OS_CHOICES,
    POSTERS_URL: () => POSTERS_URL,
    POSTER_TINTS: () => POSTER_TINTS,
    POST_IMGS: () => POST_IMGS,
    PRE_LABEL: () => PRE_LABEL,
    PRIVACY_URL: () => PRIVACY_URL,
    PROFILE_COLORS: () => PROFILE_COLORS,
    PROFILE_EMOJI: () => PROFILE_EMOJI,
    RATE_SOURCES: () => RATE_SOURCES,
    REGIONS: () => REGIONS,
    REPORT_REASONS: () => REPORT_REASONS,
    REVIEW_TAGS: () => REVIEW_TAGS,
    REVIEW_TAGS_MAX: () => REVIEW_TAGS_MAX,
    REVIEW_TAGS_NOTE: () => REVIEW_TAGS_NOTE,
    ROLE_NAMES: () => ROLE_NAMES,
    SCRIPTING_IMPORT_URL: () => SCRIPTING_IMPORT_URL,
    SEATS_URL: () => SEATS_URL,
    SHOWS_MAX: () => SHOWS_MAX,
    SHOWTIMES_URL: () => SHOWTIMES_URL,
    SHOW_KINDS: () => SHOW_KINDS,
    SITE_URL: () => SITE_URL,
    SK_AT: () => SK_AT,
    STATUS_LABEL: () => STATUS_LABEL,
    STREAMS: () => STREAMS,
    STREAM_ICON: () => STREAM_ICON,
    STREAM_MARK: () => STREAM_MARK,
    STREAM_NAME: () => STREAM_NAME,
    SYNC_ONE: () => SYNC_ONE,
    TERMS_URL: () => TERMS_URL,
    TMDB_LINKS: () => TMDB_LINKS,
    TV_KEY: () => TV_KEY,
    TW: () => TW,
    TW_AT: () => TW_AT,
    TW_FAR_URL: () => TW_FAR_URL,
    TW_MOVIES_URL: () => TW_MOVIES_URL,
    TW_NEAR_URL: () => TW_NEAR_URL,
    UPCOMING_URL: () => UPCOMING_URL,
    WALL_LANGS: () => WALL_LANGS,
    WATCH_HOW: () => WATCH_HOW,
    WATCH_MAX: () => WATCH_MAX,
    WEEK: () => WEEK,
    WINDOWS: () => WINDOWS,
    YEAR_RATINGS_URL: () => YEAR_RATINGS_URL,
    aboutWith: () => aboutWith,
    abroadHits: () => abroadHits,
    abroadLine: () => abroadLine,
    abroadReady: () => abroadReady,
    addDays: () => addDays,
    addNote: () => addNote,
    addWatchPlan: () => addWatchPlan,
    adoptRatings: () => adoptRatings,
    agoLabel: () => agoLabel,
    atDayLive: () => atDayLive,
    atYearHint: () => atYearHint,
    audioTwin: () => audioTwin,
    auditCands: () => auditCands,
    auditIdents: () => auditIdents,
    auditMoves: () => auditMoves,
    auditPlan: () => auditPlan,
    auditRatedKeys: () => auditRatedKeys,
    auditTodo: () => auditTodo,
    baseTitle: () => baseTitle,
    bonusFor: () => bonusFor,
    bonusPosts: () => bonusPosts,
    bookingUrl: () => bookingUrl,
    boxByCountry: () => boxByCountry,
    boxByIssuer: () => boxByIssuer,
    boxCountries: () => boxCountries,
    boxCountriesPicked: () => boxCountriesPicked,
    boxCountryTag: () => boxCountryTag,
    boxCountryText: () => boxCountryText,
    boxDay: () => boxDay,
    boxDayLabel: () => boxDayLabel,
    boxFacets: () => boxFacets,
    boxFirstRun: () => boxFirstRun,
    boxHasLaterRun: () => boxHasLaterRun,
    boxInfo: () => boxInfo,
    boxInfoBy: () => boxInfoBy,
    boxInfoRows: () => boxInfoRows,
    boxIsRerun: () => boxIsRerun,
    boxIssuers: () => boxIssuers,
    boxMainCountry: () => boxMainCountry,
    boxMainIssuer: () => boxMainIssuer,
    boxMatcher: () => boxMatcher,
    boxOfficeBy: () => boxOfficeBy,
    boxOfficeFooter: () => boxOfficeFooter,
    boxOfficeLabel: () => boxOfficeLabel,
    boxOfficeLines: () => boxOfficeLines,
    boxOfficeNote: () => boxOfficeNote,
    boxOfficeTitle: () => boxOfficeTitle,
    boxOrigYear: () => boxOrigYear,
    boxRunRows: () => boxRunRows,
    boxRunTag: () => boxRunTag,
    boxRuns: () => boxRuns,
    boxRunsName: () => boxRunsName,
    boxSorts: () => boxSorts,
    boxStatus: () => boxStatus,
    boxStatusNote: () => boxStatusNote,
    boxWeekOptions: () => boxWeekOptions,
    boxWeekPicked: () => boxWeekPicked,
    boxYears: () => boxYears,
    boxYearsPicked: () => boxYearsPicked,
    buildFilmIndex: () => buildFilmIndex,
    byShowtime: () => byShowtime,
    cachePoster: () => cachePoster,
    calEventTitle: () => calEventTitle,
    canLive: () => canLive,
    cardImgOk: () => cardImgOk,
    catalogFind: () => catalogFind,
    catalogHit: () => catalogHit,
    catalogKnow: () => catalogKnow,
    catalogOpen: () => catalogOpen,
    catalogPeek: () => catalogPeek,
    chainAll: () => chainAll,
    chainOf: () => chainOf,
    chainWait: () => chainWait,
    checkLatest: () => checkLatest,
    cinemaAddress: () => cinemaAddress,
    cinemaApp: () => cinemaApp,
    cinemaNowId: () => cinemaNowId,
    cinemaPos: () => cinemaPos,
    cinemaSourceWarn: () => cinemaSourceWarn,
    cinemasLeft: () => cinemasLeft,
    clockLabel: () => clockLabel,
    comboIs: () => comboIs,
    comboLike: () => comboLike,
    comboOf: () => comboOf,
    comboRow: () => comboRow,
    comboTitle: () => comboTitle,
    comboTodo: () => comboTodo,
    combosAdmin: () => combosAdmin,
    communityCached: () => communityCached,
    communityKey: () => communityKey,
    communityStats: () => communityStats,
    communityTags: () => communityTags,
    communityVote: () => communityVote,
    creditLines: () => creditLines,
    dataFlowHealth: () => dataFlowHealth,
    dataJson: () => dataJson,
    dataJsonDrop: () => dataJsonDrop,
    dataKey: () => dataKey,
    dataKeyIn: () => dataKeyIn,
    dataLate: () => dataLate,
    dataReady: () => dataReady,
    dateLabel: () => dateLabel,
    datesOf: () => datesOf,
    dayHasEvent: () => dayHasEvent,
    dayShort: () => dayShort,
    deleteNote: () => deleteNote,
    deviceId: () => deviceId,
    distanceKm: () => distanceKm,
    dropEventDup: () => dropEventDup,
    dropNotesCache: () => dropNotesCache,
    dropStaleCaches: () => dropStaleCaches,
    duePlans: () => duePlans,
    editNote: () => editNote,
    enOf: () => enOf,
    eventWordOf: () => eventWordOf,
    expireShowtimes: () => expireShowtimes,
    extractTmdbKey: () => extractTmdbKey,
    faceAsk: () => faceAsk,
    faceOf: () => faceOf,
    faceWhole: () => faceWhole,
    favApart: () => favApart,
    favDrop: () => favDrop,
    favFill: () => favFill,
    favFix: () => favFix,
    favJoin: () => favJoin,
    favMovieBox: () => favMovieBox,
    favMovieRows: () => favMovieRows,
    favNamed: () => favNamed,
    favRelease: () => favRelease,
    favSame: () => favSame,
    favSnapGet: () => favSnapGet,
    favSnapSet: () => favSnapSet,
    favSure: () => favSure,
    favTwin: () => favTwin,
    favUniq: () => favUniq,
    feedbackCat: () => feedbackCat,
    feedbackHere: () => feedbackHere,
    feedbackLog: () => feedbackLog,
    feedbackMarkSeen: () => feedbackMarkSeen,
    feedbackMore: () => feedbackMore,
    feedbackNewNow: () => feedbackNewNow,
    feedbackSent: () => feedbackSent,
    feedbackTime: () => feedbackTime,
    feedbackUnread: () => feedbackUnread,
    festCreditLines: () => festCreditLines,
    festHits: () => festHits,
    festLogReady: () => festLogReady,
    festPoster: () => festPoster,
    festYearFilm: () => festYearFilm,
    festivalAllLine: () => festivalAllLine,
    festivalChipNote: () => festivalChipNote,
    festivalCinema: () => festivalCinema,
    festivalDates: () => festivalDates,
    festivalDay: () => festivalDay,
    festivalDefaultDate: () => festivalDefaultDate,
    festivalFilmOf: () => festivalFilmOf,
    festivalFilmSessions: () => festivalFilmSessions,
    festivalFind: () => festivalFind,
    festivalFooter: () => festivalFooter,
    festivalGroups: () => festivalGroups,
    festivalLines: () => festivalLines,
    festivalNote: () => festivalNote,
    festivalPeriod: () => festivalPeriod,
    festivalPick: () => festivalPick,
    festivalPlace: () => festivalPlace,
    festivalSearch: () => festivalSearch,
    festivalSearchLines: () => festivalSearchLines,
    festivalState: () => festivalState,
    festivalStateLabel: () => festivalStateLabel,
    festivalStatusLine: () => festivalStatusLine,
    festivalTrailer: () => festivalTrailer,
    festivalYears: () => festivalYears,
    festivalsAny: () => festivalsAny,
    festivalsPeek: () => festivalsPeek,
    festivalsReady: () => festivalsReady,
    fidKnown: () => fidKnown,
    fidPick: () => fidPick,
    fidsFor: () => fidsFor,
    fillMovieDay: () => fillMovieDay,
    fillRuntimes: () => fillRuntimes,
    filmHint: () => filmHint,
    filmIdIn: () => filmIdIn,
    filmIdKeyIn: () => filmIdKeyIn,
    filmIdOf: () => filmIdOf,
    filmImdbId: () => filmImdbId,
    filmIndexReady: () => filmIndexReady,
    filmRelated: () => filmRelated,
    filmRuntime: () => filmRuntime,
    filmStreams: () => filmStreams,
    filmTitle: () => filmTitle,
    filterVersions: () => filterVersions,
    filterVersionsAny: () => filterVersionsAny,
    findGenreCandidates: () => findGenreCandidates,
    findGenreCandidatesFor: () => findGenreCandidatesFor,
    findListedMovie: () => findListedMovie,
    findShowtimes: () => findShowtimes,
    findShowtimesMulti: () => findShowtimesMulti,
    findTries: () => findTries,
    fmt: () => fmt,
    fmtShow: () => fmtShow,
    foldFormatTitles: () => foldFormatTitles,
    forceServed: () => forceServed,
    forceUpcoming: () => forceUpcoming,
    foregroundTask: () => foregroundTask,
    forgetMyVotes: () => forgetMyVotes,
    forgetNotes: () => forgetNotes,
    formatLabels: () => formatLabels,
    formatsOf: () => formatsOf,
    genreFirst: () => genreFirst,
    genreNames: () => genreNames,
    giftImg: () => giftImg,
    giftKind: () => giftKind,
    giftLabel: () => giftLabel,
    giftMine: () => giftMine,
    giftSizeLabel: () => giftSizeLabel,
    giftWall: () => giftWall,
    giftWallInfo: () => giftWallInfo,
    globalSearch: () => globalSearch,
    groupByMovie: () => groupByMovie,
    hallOf: () => hallOf,
    hotFilms: () => hotFilms,
    howLabel: () => howLabel,
    identOverOf: () => identOverOf,
    identify: () => identify,
    imdbById: () => imdbById,
    imdbRuntime: () => imdbRuntime,
    imdbSearch: () => imdbSearch,
    introLangName: () => introLangName,
    introNow: () => introNow,
    inviteHeld: () => inviteHeld,
    inviteHold: () => inviteHold,
    isAudio: () => isAudio,
    isChainSlug: () => isChainSlug,
    isFavMovie: () => isFavMovie,
    isFestStill: () => isFestStill,
    isLate: () => isLate,
    isLocalSrc: () => isLocalSrc,
    isMono: () => isMono,
    isNextWeek: () => isNextWeek,
    isOffline: () => isOffline,
    isReissue: () => isReissue,
    isTv: () => isTv,
    isWatch: () => isWatch,
    isoWeek: () => isoWeek,
    issuerRecent: () => issuerRecent,
    issuerTag: () => issuerTag,
    issuersNow: () => issuersNow,
    kmLabel: () => kmLabel,
    labelEvent: () => labelEvent,
    labelWords: () => labelWords,
    langOf: () => langOf,
    lastNight: () => lastNight,
    lateHome: () => lateHome,
    lateIsTonight: () => lateIsTonight,
    linkMovies: () => linkMovies,
    listFav: () => listFav,
    listFilmInfo: () => listFilmInfo,
    listFilmOf: () => listFilmOf,
    loadAbroad: () => loadAbroad,
    loadBoxFor: () => loadBoxFor,
    loadBoxOffice: () => loadBoxOffice,
    loadBoxOfficeFull: () => loadBoxOfficeFull,
    loadBoxOfficeWeeks: () => loadBoxOfficeWeeks,
    loadCinemas: () => loadCinemas,
    loadCommunitySummary: () => loadCommunitySummary,
    loadDataStatus: () => loadDataStatus,
    loadFestLog: () => loadFestLog,
    loadFestivals: () => loadFestivals,
    loadFilmIndex: () => loadFilmIndex,
    loadGenreOver: () => loadGenreOver,
    loadIntro: () => loadIntro,
    loadMacStatus: () => loadMacStatus,
    loadMeta: () => loadMeta,
    loadMovieBoard: () => loadMovieBoard,
    loadMovies: () => loadMovies,
    loadMyFeedback: () => loadMyFeedback,
    loadNotes: () => loadNotes,
    loadNotice: () => loadNotice,
    loadOverAll: () => loadOverAll,
    loadQuickDeck: () => loadQuickDeck,
    loadRecentReleases: () => loadRecentReleases,
    loadSeats: () => loadSeats,
    loadSettings: () => loadSettings,
    loadSoonBoard: () => loadSoonBoard,
    loadStreamsTw: () => loadStreamsTw,
    loadTheme: () => loadTheme,
    loadThemeExtra: () => loadThemeExtra,
    loadUpcoming: () => loadUpcoming,
    loadWeekFilms: () => loadWeekFilms,
    loadYearRatings: () => loadYearRatings,
    locBody: () => locBody,
    locOf: () => locOf,
    locText: () => locText,
    looseSameFilm: () => looseSameFilm,
    looseTitle: () => looseTitle,
    mapsUrl: () => mapsUrl,
    matchBoxOffice: () => matchBoxOffice,
    mdY: () => mdY,
    mergeChain: () => mergeChain,
    mergeOfficial: () => mergeOfficial,
    metaPatchIdent: () => metaPatchIdent,
    money: () => money,
    monoTwin: () => monoTwin,
    movieAbout: () => movieAbout,
    movieAboutOver: () => movieAboutOver,
    movieBoard: () => movieBoard,
    movieCinemaVersions: () => movieCinemaVersions,
    movieDay: () => movieDay,
    movieDayFilled: () => movieDayFilled,
    movieDays: () => movieDays,
    movieExtras: () => movieExtras,
    movieGenreCodes: () => movieGenreCodes,
    movieGenres: () => movieGenres,
    movieLines: () => movieLines,
    moviePeople: () => moviePeople,
    moviePoster: () => moviePoster,
    movieRatings: () => movieRatings,
    movieRows: () => movieRows,
    movieRuntime: () => movieRuntime,
    moviesOf: () => moviesOf,
    moviesReading: () => moviesReading,
    multiDayLive: () => multiDayLive,
    multiDetail: () => multiDetail,
    multiLabel: () => multiLabel,
    nearest: () => nearest,
    netNote: () => netNote,
    netRetry: () => netRetry,
    nextShow: () => nextShow,
    nightLong: () => nightLong,
    nightShort: () => nightShort,
    normImageUrl: () => normImageUrl,
    normTitle: () => normTitle,
    noteCinemaCount: () => noteCinemaCount,
    noteCombo: () => noteCombo,
    noteDate: () => noteDate,
    noteGenreOver: () => noteGenreOver,
    noteHasContact: () => noteHasContact,
    noteHot: () => noteHot,
    noteLooksSpoiler: () => noteLooksSpoiler,
    noteMax: () => noteMax,
    noteMove: () => noteMove,
    notePlain: () => notePlain,
    noteShows: () => noteShows,
    noteTidy: () => noteTidy,
    notesCached: () => notesCached,
    notifyEndPick: () => notifyEndPick,
    notifyEvPick: () => notifyEvPick,
    notifyFavs: () => notifyFavs,
    notifyPayload: () => notifyPayload,
    notifyPrefs: () => notifyPrefs,
    notifyQuiet: () => notifyQuiet,
    notifyScope: () => notifyScope,
    nowFilter: () => nowFilter,
    nowGroupLine: () => nowGroupLine,
    nowHM: () => nowHM,
    nowTag: () => nowTag,
    officialAbout: () => officialAbout,
    officialAboutFor: () => officialAboutFor,
    officialCinemasFor: () => officialCinemasFor,
    okFavPeople: () => okFavPeople,
    okShows: () => okShows,
    oldFilm: () => oldFilm,
    onEntryWrite: () => onEntryWrite,
    onlyFilms: () => onlyFilms,
    openPlans: () => openPlans,
    origTitle: () => origTitle,
    osDetect: () => osDetect,
    osLabel: () => osLabel,
    osMatch: () => osMatch,
    otherTitles: () => otherTitles,
    overApplies: () => overApplies,
    overKeyOf: () => overKeyOf,
    overWriteKey: () => overWriteKey,
    peopleAllLoaded: () => peopleAllLoaded,
    peopleNowSoon: () => peopleNowSoon,
    peopleRest: () => peopleRest,
    peopleSearched: () => peopleSearched,
    personFind: () => personFind,
    personImg: () => personImg,
    personNameKey: () => personNameKey,
    personPage: () => personPage,
    personPoster: () => personPoster,
    placeLabel: () => placeLabel,
    planWhen: () => planWhen,
    popcornCount: () => popcornCount,
    popcornLabel: () => popcornLabel,
    popcornShort: () => popcornShort,
    popcornTier: () => popcornTier,
    posterGiven: () => posterGiven,
    posterLight: () => posterLight,
    posterOver: () => posterOver,
    posterReady: () => posterReady,
    posterSrc: () => posterSrc,
    posterTint: () => posterTint,
    prefetchPosters: () => prefetchPosters,
    profileColor: () => profileColor,
    profileInk: () => profileInk,
    profileSkipped: () => profileSkipped,
    pullRefresh: () => pullRefresh,
    pullRoot: () => pullRoot,
    railKeep: () => railKeep,
    railSnapGet: () => railSnapGet,
    railSnapSet: () => railSnapSet,
    rateNotes: () => rateNotes,
    rateShown: () => rateShown,
    ratingShort: () => ratingShort,
    ratingTier: () => ratingTier,
    ratingsOfIdent: () => ratingsOfIdent,
    releaseLabel: () => releaseLabel,
    releaseOf: () => releaseOf,
    replyFeedback: () => replyFeedback,
    reportGenres: () => reportGenres,
    reportNote: () => reportNote,
    reportShows: () => reportShows,
    rerunByName: () => rerunByName,
    rerunDataReady: () => rerunDataReady,
    reviewTagLabel: () => reviewTagLabel,
    reviewTagSay: () => reviewTagSay,
    reviewTagsFull: () => reviewTagsFull,
    reviewTagsToggle: () => reviewTagsToggle,
    roleText: () => roleText,
    rtScores: () => rtScores,
    runtimeLabel: () => runtimeLabel,
    runtimeOver: () => runtimeOver,
    sameMovieKey: () => sameMovieKey,
    saveNote: () => saveNote,
    saveSettings: () => saveSettings,
    saysRerun: () => saysRerun,
    searchCinemas: () => searchCinemas,
    searchPeople: () => searchPeople,
    searchTitles: () => searchTitles,
    seatHallKey: () => seatHallKey,
    seatList: () => seatList,
    seatParse: () => seatParse,
    seatRowLabel: () => seatRowLabel,
    seatTidy: () => seatTidy,
    seatTips: () => seatTips,
    seatWithHall: () => seatWithHall,
    seenLabel: () => seenLabel,
    sendFeedback: () => sendFeedback,
    serverMeta: () => serverMeta,
    serverPoster: () => serverPoster,
    setAccount: () => setAccount,
    setBoxRelease: () => setBoxRelease,
    setMetaEnabled: () => setMetaEnabled,
    setMetaFull: () => setMetaFull,
    setNotesViaSite: () => setNotesViaSite,
    setProfileSkipped: () => setProfileSkipped,
    setServedLocal: () => setServedLocal,
    setSettingsSavedHook: () => setSettingsSavedHook,
    setSiteBase: () => setSiteBase,
    settingsStored: () => settingsStored,
    shareText: () => shareText,
    showDay: () => showDay,
    showId: () => showId,
    showKindName: () => showKindName,
    showKindOf: () => showKindOf,
    showMark: () => showMark,
    showMinute: () => showMinute,
    showNowIn: () => showNowIn,
    showNowOf: () => showNowOf,
    showOver: () => showOver,
    showWhen: () => showWhen,
    shownTitle: () => shownTitle,
    showtimesStaleNote: () => showtimesStaleNote,
    showtimesUpdated: () => showtimesUpdated,
    signedIn: () => signedIn,
    siteApi: () => siteApi,
    social: () => social,
    socialCall: () => socialCall,
    soonBoard: () => soonBoard,
    soonGroups: () => soonGroups,
    sourceRelease: () => sourceRelease,
    splitFids: () => splitFids,
    splitMono: () => splitMono,
    spoilNote: () => spoilNote,
    statusText: () => statusText,
    streamUrl: () => streamUrl,
    streamsLocal: () => streamsLocal,
    stripEventWords: () => stripEventWords,
    stripFormatWords: () => stripFormatWords,
    syncApply: () => syncApply,
    syncGuess: () => syncGuess,
    syncInto: () => syncInto,
    syncJoin: () => syncJoin,
    syncMerge: () => syncMerge,
    syncPick: () => syncPick,
    syncRead: () => syncRead,
    syncSent: () => syncSent,
    syncSig: () => syncSig,
    themeHas: () => themeHas,
    ticketsText: () => ticketsText,
    tidyLabel: () => tidyLabel,
    titleStem: () => titleStem,
    tmdbDirOf: () => tmdbDirOf,
    tmdbFew: () => tmdbFew,
    tmdbMovieUrl: () => tmdbMovieUrl,
    tmdbOfImdb: () => tmdbOfImdb,
    tmdbPosterPage: () => tmdbPosterPage,
    tmdbRuntime: () => tmdbRuntime,
    tmdbRuntimeOf: () => tmdbRuntimeOf,
    tmdbTest: () => tmdbTest,
    tmdbTier: () => tmdbTier,
    todayTPE: () => todayTPE,
    toggleFavMovie: () => toggleFavMovie,
    toggleWatch: () => toggleWatch,
    tomatoLabel: () => tomatoLabel,
    tomatoTier: () => tomatoTier,
    topReviewTags: () => topReviewTags,
    tpeDate: () => tpeDate,
    trailerOther: () => trailerOther,
    tvId: () => tvId,
    tvIn: () => tvIn,
    tvKey: () => tvKey,
    tvKnown: () => tvKnown,
    tvNeed: () => tvNeed,
    tvNote: () => tvNote,
    tvTag: () => tvTag,
    twDayLive: () => twDayLive,
    twDayOfTmdb: () => twDayOfTmdb,
    twFilmOfImdb: () => twFilmOfImdb,
    twFilmOfTitle: () => twFilmOfTitle,
    twInfo: () => twInfo,
    twListOf: () => twListOf,
    twMovieHeadRaw: () => twMovieHeadRaw,
    twMovieUrl: () => twMovieUrl,
    twMoviesRaw: () => twMoviesRaw,
    twOwnDay: () => twOwnDay,
    twReleaseDate: () => twReleaseDate,
    twinTitles: () => twinTitles,
    upcomingJoin: () => upcomingJoin,
    useAppFirst: () => useAppFirst,
    useEvent: () => useEvent,
    useFavPing: () => useFavPing,
    useFullPing: () => useFullPing,
    useOpenPing: () => useOpenPing,
    useVerPing: () => useVerPing,
    useWebPing: () => useWebPing,
    versionKey: () => versionKey,
    viewingsOf: () => viewingsOf,
    voteForget: () => voteForget,
    voteNote: () => voteNote,
    votesShort: () => votesShort,
    wallLang: () => wallLang,
    watchSlim: () => watchSlim,
    weekFilms: () => weekFilms,
    weekRail: () => weekRail,
    weekRailTitle: () => weekRailTitle,
    weekStart: () => weekStart,
    weekday: () => weekday,
    withLabel: () => withLabel,
    withYr: () => withYr,
    yearCardYear: () => yearCardYear,
    yearCatchUp: () => yearCatchUp,
    yearRatingKey: () => yearRatingKey,
    ytScore: () => ytScore,
    zhLabel: () => zhLabel
  });

  // src/parsers.gen.ts
  var PARSERS_JS = `function parseTwIndex(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const out = [];
  const seen = {};
  let city = "";
  for (const el of Array.from(doc.querySelectorAll('h2, a[href^="/cinemas/"]'))) {
    if (el.tagName === "H2") {
      city = clean(el.querySelector("a")?.textContent || el.textContent).replace(/\\(.*$/, "").trim();
      continue;
    }
    const m = (el.getAttribute("href") || "").match(/^\\/cinemas\\/([^/]+)\\/$/);
    if (!m || seen[m[1]]) continue;
    const name = clean(el.querySelector("h3")?.textContent);
    if (!name) continue;
    seen[m[1]] = true;
    out.push({ id: m[1], name, district: clean(el.querySelector("p")?.textContent), city });
  }
  return out;
}
function parseTwDay(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const uncut = (t) => {
    const pair = { "「": "」", "『": "』", "（": "）", "(": ")", "《": "》", "【": "】", "〈": "〉" };
    const open = [];
    for (const ch of Array.from(t)) {
      if (pair[ch]) open.push(pair[ch]);
      else if (open.length && ch === open[open.length - 1]) open.pop();
    }
    return open.length ? t.replace(/[\\s\\-–—:：,，、.]+$/, "") + "…" + open.reverse().join("") : t;
  };
  const timeRe = /^(?:[01]\\d|2[0-3]):[0-5]\\d$/;
  const heading = Array.from(doc.querySelectorAll("h2")).map((e) => clean(e.textContent)).find((s) => /\\d{4}-\\d{2}-\\d{2}\\s*片單/.test(s));
  const date = heading ? heading.match(/\\d{4}-\\d{2}-\\d{2}/)[0] : "";
  const dates = [];
  for (const a of Array.from(doc.querySelectorAll('a[href^="/cinemas/"]'))) {
    const m = (a.getAttribute("href") || "").match(/^\\/cinemas\\/[^/]+\\/(\\d{4}-\\d{2}-\\d{2})\\/$/);
    if (m && dates.indexOf(m[1]) < 0) dates.push(m[1]);
  }
  if (date && dates.indexOf(date) < 0) dates.unshift(date);
  dates.sort();
  let address = "";
  for (const el of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
    try {
      const obj = JSON.parse(el.textContent || "");
      if (obj["@type"] === "MovieTheater") address = clean(obj.address && obj.address.streetAddress);
    } catch (_) {
    }
  }
  const bookingEl = Array.from(doc.querySelectorAll("a[href]")).find(
    (a) => /前往訂票/.test(a.textContent || "") && /^https:\\/\\//.test(a.getAttribute("href") || "")
  );
  const movies = [];
  for (const card of Array.from(doc.querySelectorAll(".card"))) {
    const titleEl = card.querySelector(".card-title");
    if (!titleEl) continue;
    const title = uncut(clean(titleEl.textContent));
    const badges = Array.from(card.querySelectorAll(".badge-sm")).map((e) => clean(e.textContent));
    const rt = badges.find((s) => /^\\d+\\s*分$/.test(s));
    const rating = badges.find((s) => /級$/.test(s)) || "";
    const versions = [];
    for (const row of Array.from(card.querySelectorAll(".flex.flex-wrap.items-center.gap-2"))) {
      const times = Array.from(row.querySelectorAll(".font-mono")).map((e) => clean(e.textContent)).filter((s) => timeRe.test(s));
      if (!times.length) continue;
      const labelEl = Array.from(row.children).find((e) => !e.classList.contains("font-mono"));
      const label = clean(labelEl && labelEl.textContent) || "一般場";
      const uniq = times.filter((t, i) => times.indexOf(t) === i).sort();
      const old = versions.find((v) => v.label === label);
      if (old) old.times = old.times.concat(uniq.filter((t) => old.times.indexOf(t) < 0)).sort();
      else versions.push({ label, times: uniq });
    }
    if (title && versions.length)
      movies.push({ title, runtime: rt ? Number(rt.match(/\\d+/)[0]) : 0, rating, versions });
  }
  return {
    cinema: clean(doc.querySelector("h1")?.textContent),
    address,
    date,
    dates,
    booking: bookingEl ? bookingEl.getAttribute("href") || "" : "",
    movies
  };
}
function parseEslite(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const schedules = {};
  const add = (day, title, runtime, label, time) => {
    if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(day) || !title || !/^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(time)) return;
    const list = schedules[day] || (schedules[day] = []);
    let m = list.find((x) => x.title === title && x.runtime === runtime);
    if (!m) list.push(m = { title, runtime, versions: [] });
    let v = m.versions.find((x) => x.label === label);
    if (!v) m.versions.push(v = { label, times: [] });
    if (v.times.indexOf(time) < 0) v.times.push(time);
  };
  const updated = (doc.body.textContent || "").match(/最後更新時間[：:]\\s*(\\d{4})-(\\d{2})-(\\d{2})/);
  if (!updated) throw new Error("讀不到誠品官網的更新日期，無法判斷場次年份");
  const anchor = Date.parse(\`\${updated[1]}-\${updated[2]}-\${updated[3]}T12:00:00+08:00\`);
  for (const box of Array.from(doc.querySelectorAll(".box"))) {
    const title = clean(box.querySelector(".intro .left p")?.textContent);
    if (!title) continue;
    const info = clean(box.querySelector(".intro .right")?.textContent);
    const runtime = Number((info.match(/片長[：:]\\s*(\\d+)\\s*分鐘/) || [])[1] || 0);
    const subtitle = (info.match(/字幕[：:]\\s*([^\\s]+)/) || [])[1] || "";
    for (const slide of Array.from(box.querySelectorAll(".time-swiper .swiper-slide"))) {
      const md = clean(slide.querySelector("p")?.textContent).match(/^(\\d{1,2})\\/(\\d{1,2})/);
      if (!md) continue;
      const mm = md[1].padStart(2, "0"), dd = md[2].padStart(2, "0");
      const y = Number(updated[1]);
      const cands = [y - 1, y, y + 1].map((yy) => \`\${yy}-\${mm}-\${dd}\`);
      cands.sort(
        (a, b) => Math.abs(Date.parse(a + "T12:00:00+08:00") - anchor) - Math.abs(Date.parse(b + "T12:00:00+08:00") - anchor)
      );
      for (const li of Array.from(slide.querySelectorAll("li")))
        add(cands[0], title, runtime, subtitle ? \`字幕 \${subtitle}\` : "一般場", clean(li.textContent));
    }
  }
  return { schedules, notice: "" };
}
function parseSpotHs(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const schedules = {};
  let notice = "";
  const add = (day, title, runtime, label, time) => {
    if (!title || !/^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(time)) return;
    const list = schedules[day] || (schedules[day] = []);
    let m = list.find((x) => x.title === title && x.runtime === runtime);
    if (!m) list.push(m = { title, runtime, versions: [] });
    let v = m.versions.find((x) => x.label === label);
    if (!v) m.versions.push(v = { label, times: [] });
    if (v.times.indexOf(time) < 0) v.times.push(time);
  };
  const tables = Array.from(doc.querySelectorAll("table[id]")).filter((t) => /^\\d{8}$/.test(t.id));
  const halls = [];
  for (const t of tables) if (t.parentElement && halls.indexOf(t.parentElement) < 0) halls.push(t.parentElement);
  for (const table of tables) {
    const day = table.id.replace(/^(\\d{4})(\\d{2})(\\d{2})$/, "$1-$2-$3");
    const hall = \`第 \${halls.indexOf(table.parentElement) + 1} 廳\`;
    for (const row of Array.from(table.querySelectorAll("tr"))) {
      const cells = Array.from(row.children).filter((el) => /^(TD|TH)$/.test(el.tagName));
      const ti = cells.findIndex((el) => /^\\d{2}:\\d{2}$/.test(clean(el.textContent)));
      if (ti < 0) {
        if (/影展|包場/.test(row.textContent || ""))
          notice = "部分日期有影展／包場，官網沒列出的個別場次不會出現，請另查官方活動頁。";
        continue;
      }
      const titleCell = cells[ti + 1];
      if (!titleCell) continue;
      const holder = titleCell.cloneNode(true);
      for (const br of Array.from(holder.querySelectorAll("br"))) br.replaceWith("\\n");
      const lines = (holder.textContent || "").split("\\n").map(clean).filter(Boolean);
      const title = (lines[0] || "").replace(/^(?:金熊|金棕櫚|金獅)\\s*[-－–]\\s*/, "") + (/^[（(][^（()）]{1,8}場[)）]$/.test(lines[1] || "") ? \` \${lines[1]}\` : "");
      const rtText = clean(cells[ti + 2]?.textContent);
      const subtitle = clean(cells[ti + 3]?.textContent);
      add(day, title, /^\\d+$/.test(rtText) ? Number(rtText) : 0, hall + (subtitle ? \`｜字幕 \${subtitle}\` : ""), clean(cells[ti].textContent));
    }
  }
  return { schedules, notice };
}
function parseSpotMovie(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const title = clean(doc.querySelector(".movie_title")?.textContent).replace(/([：:])\\s+/g, "$1");
  if (!title) return null;
  const body = doc.body.textContent || "";
  const runtime = Number((body.match(/(\\d+)\\s*min/i) || [])[1] || 0);
  const k = body.indexOf("放映時刻");
  const entries = [];
  if (k >= 0) {
    const seg = body.slice(k).split(/Add\\s/)[0];
    const marks = Array.from(seg.matchAll(/(\\d{1,2})\\/(\\d{1,2})\\s*\\([一二三四五六日]\\)/g));
    marks.forEach((mk, i) => {
      const part = seg.slice((mk.index || 0) + mk[0].length, i + 1 < marks.length ? marks[i + 1].index : void 0);
      const times = Array.from(part.matchAll(/(\\d{1,2}):(\\d{2})/g)).map((t) => t[1].padStart(2, "0") + ":" + t[2]).filter((t) => /^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(t));
      if (times.length) entries.push({ month: Number(mk[1]), day: Number(mk[2]), times });
    });
  }
  return { title, runtime, entries };
}
function parseLux(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const out = [];
  for (const a of Array.from(doc.querySelectorAll('.movie_all_list a[href*="movie_item.php"]'))) {
    const id = ((a.getAttribute("href") || "").match(/film_id=(\\d+)/) || [])[1];
    const h1 = a.querySelector("h1");
    if (!id || !h1) continue;
    const holder = h1.cloneNode(true);
    for (const sp of Array.from(holder.querySelectorAll("span"))) sp.remove();
    const title = clean(holder.textContent);
    const entries = [];
    let cur = null;
    for (const el of Array.from(a.querySelectorAll("h3, li"))) {
      const txt = clean(el.textContent);
      if (el.tagName === "H3") {
        const md = txt.match(/(\\d{1,2})\\/(\\d{1,2})/);
        cur = md ? { month: Number(md[1]), day: Number(md[2]), times: [] } : null;
        if (cur) entries.push(cur);
      } else if (cur) {
        const m = txt.match(/^(\\d{1,2}):(\\d{2})\\s*(?:\\|\\s*(\\S+))?/);
        if (m) cur.times.push({ t: m[1].padStart(2, "0") + ":" + m[2], hall: m[3] || "" });
      }
    }
    if (title && entries.some((e) => e.times.length)) {
      const old = out.find((x) => x.id === id);
      if (!old) out.push({ id, title, entries });
    }
  }
  return out;
}
function parseNwac(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const out = [];
  const seen = {};
  for (const slide of Array.from(doc.querySelectorAll(".swiper-slide[data-year][data-month]"))) {
    const y = Number(slide.getAttribute("data-year")), mo = Number(slide.getAttribute("data-month"));
    if (!y || !mo) continue;
    for (const item of Array.from(slide.querySelectorAll(".calendar__item"))) {
      if (/not-current-month/.test(item.getAttribute("class") || "")) continue;
      const d = Number(clean(item.querySelector(".calendar__head span")?.textContent));
      if (!d) continue;
      const date = \`\${y}-\${String(mo).padStart(2, "0")}-\${String(d).padStart(2, "0")}\`;
      for (const ev of Array.from(item.querySelectorAll(".event"))) {
        const raw = clean(ev.querySelector(".event-title")?.textContent);
        const cut = raw.match(/^(.*[\\u3000-\\u9fff\\uff00-\\uffef])\\s*[A-Za-z][\\x20-\\x7e’‘“”éèêàçôûïüöäñ]*$/);
        const title = clean(cut ? cut[1] : raw);
        const spans = Array.from(ev.querySelectorAll(".event-intro span")).map((s) => clean(s.textContent));
        const time = (spans.find((s) => /^\\d{1,2}:\\d{2}$/.test(s)) || "").padStart(5, "0");
        const hall = spans.find((s) => s && !/^\\d{1,2}:\\d{2}$/.test(s)) || "";
        const id = ((ev.querySelector('a[href*="movies-content/"]')?.getAttribute("href") || "").match(/movies-content\\/([0-9A-Za-z]+)/) || [])[1] || "";
        const key = [date, time, hall, title].join("|");
        if (!title || !/^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(time) || seen[key]) continue;
        seen[key] = true;
        out.push({ date, title, id, hall, time });
      }
    }
  }
  return out;
}
function parseFz15(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const out = [];
  for (const tr of Array.from(doc.querySelectorAll("tr"))) {
    const cell = tr.querySelector("td.film_title");
    if (!cell) continue;
    const cats = Array.from(tr.querySelectorAll("td.cat")).map((td) => clean(td.textContent));
    const md = ((cats[0] || "").match(/^(\\d{1,2})\\/(\\d{1,2})/) || []).slice(1).map((x) => x.padStart(2, "0")).join("-");
    const time = ((cats[1] || "").match(/^(\\d{1,2}):(\\d{2})$/) || []).slice(1).map((x, i) => i ? x : x.padStart(2, "0")).join(":");
    const a = cell.querySelector("a");
    const title = clean(a?.getAttribute("title") || a?.textContent);
    const sid = ((a?.getAttribute("href") || "").match(/[?&]sid=([0-9A-Za-z]+)/) || [])[1] || "";
    const k = cell.querySelector(".ticketing_method");
    const kind = /\\bsell\\b/.test(k?.getAttribute("class") || "") ? "sell" : /\\bapply\\b/.test(k?.getAttribute("class") || "") ? "apply" : /\\brequest\\b/.test(k?.getAttribute("class") || "") ? "request" : clean(k?.textContent);
    const rest = cats.slice(2);
    const runtime = Number((rest.join(" ").match(/(\\d{1,3})\\s*min/i) || [])[1] || 0);
    const rating = rest.find((x) => /級$/.test(x)) || "";
    if (!md || !time || !title) continue;
    out.push({ md, time, title, sid, kind, runtime, rating });
  }
  return out;
}
function parseNwacFilm(doc) {
  const text = String(doc.querySelector(".specification")?.textContent || doc.body.textContent || "").replace(/\\s+/g, " ");
  const rt = text.match(/片長[：:]\\s*(\\d{1,3})\\s*(?:min|分)/i);
  const g = text.match(/級別[：:]\\s*(普遍級|保護級|輔導?級?\\s*(?:12|15|十二|十五)\\s*歲?級?|輔\\d{2}級?|限制級)/);
  let rating = g ? g[1].replace(/\\s+/g, "") : "";
  if (/^輔/.test(rating)) rating = /15|十五/.test(rating) ? "輔15級" : "輔12級";
  return { runtime: rt ? Number(rt[1]) : 0, rating };
}
function parseLuxFilm(doc) {
  const text = String(doc.body.textContent || "").replace(/\\s+/g, " ");
  return {
    runtime: Number((text.match(/長度\\s*\\|\\s*(\\d+)\\s*min/i) || [])[1] || 0),
    rating: (text.match(/級別\\s*\\|\\s*(\\S+?級)/) || [])[1] || ""
  };
}
function parseAtRegion(doc) {
  const out = [];
  const region = ((doc.querySelector('link[rel="canonical"]')?.getAttribute("href") || "").match(/\\/(a\\d\\d)\\//) || [])[1] || "";
  for (const a of Array.from(doc.querySelectorAll('a[href^="/showtime/t"]'))) {
    const m = (a.getAttribute("href") || "").match(/^\\/showtime\\/(t\\w+)\\/(a\\d\\d)\\/$/);
    const name = String(a.textContent || "").replace(/\\s+/g, " ").trim();
    if (!m || !name || region && m[2] !== region || out.some((x) => x.id === m[1])) continue;
    out.push({ id: m[1], region: m[2], name });
  }
  return out;
}
function parseAtDay(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const RATING = { G: "普遍級", P: "保護級", F2: "輔12級", F5: "輔15級", R: "限制級" };
  const info = Array.from(doc.querySelectorAll("li")).map((li) => clean(li.textContent));
  const address = (info.find((s) => /^地址[:：]/.test(s)) || "").replace(/^地址[:：]\\s*/, "").replace(/\\s*\\(地圖\\)\\s*$/, "");
  const siteEl = Array.from(doc.querySelectorAll("li")).find((li) => /^網站[:：]/.test(clean(li.textContent)));
  const site = siteEl?.querySelector("a")?.getAttribute("href") || "";
  const h3 = Array.from(doc.querySelectorAll("h3")).map((e) => clean(e.textContent)).find((s) => /\\d{4}\\/\\d{2}\\/\\d{2}/.test(s)) || "";
  const date = (h3.match(/\\d{4}\\/\\d{2}\\/\\d{2}/) || [""])[0].replace(/\\//g, "-");
  const listed = Array.from(new Set(Array.from(doc.querySelectorAll('script[type="application/ld+json"]')).flatMap((e) => Array.from(String(e.textContent || "").matchAll(/【([^【】]+)】/g)).map((m) => clean(m[1])))));
  const whole = (t) => {
    const a = Array.from(t);
    if (a.indexOf("?") < 0 || listed.indexOf(t) >= 0 || a.filter((c) => c !== "?" && c !== " ").length < 4) return t;
    const fit = listed.filter((x) => {
      const b = Array.from(x);
      return b.length === a.length && a.every((c, i) => c === "?" || c === b[i]);
    });
    return fit.length === 1 ? fit[0] : t;
  };
  const movies = [];
  for (const table of Array.from(doc.querySelectorAll("#theaterShowtimeTable, ul[id='theaterShowtimeTable']"))) {
    const title = whole(clean(table.querySelector(".filmTitle a")?.textContent));
    if (!title) continue;
    const text = clean(table.textContent);
    const runtime = Number((text.match(/片長[:：]\\s*(\\d+)\\s*分/) || [])[1] || 0);
    const cer = ((table.querySelector('img[src*="cer_"]')?.getAttribute("src") || "").match(/cer_(\\w+)\\./) || [])[1] || "";
    let label = "一般場";
    const times = [];
    for (const li of Array.from(table.querySelectorAll("li"))) {
      if (li.classList.contains("filmVersion")) label = clean(li.textContent) || label;
      const m = clean(li.textContent).match(/^(\\d{1,2})[:：](\\d{2})$/);
      if (m) times.push(m[1].padStart(2, "0") + ":" + m[2]);
    }
    if (!times.length) continue;
    let mv = movies.find((x) => x.title === title);
    if (!mv) movies.push(mv = { title, runtime, rating: RATING[cer] || "", versions: [] });
    let v = mv.versions.find((x) => x.label === label);
    if (!v) mv.versions.push(v = { label, times: [] });
    for (const t of times) if (v.times.indexOf(t) < 0) v.times.push(t);
  }
  return { name: clean(doc.querySelector("#section_nav")?.textContent).split("﹥").pop() || "", address, site, date, movies };
}
function parseTwMovies(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const uncut = (t) => {
    const pair = { "「": "」", "『": "』", "（": "）", "(": ")", "《": "》", "【": "】", "〈": "〉" };
    const open = [];
    for (const ch of Array.from(t)) {
      if (pair[ch]) open.push(pair[ch]);
      else if (open.length && ch === open[open.length - 1]) open.pop();
    }
    return open.length ? t.replace(/[\\s\\-–—:：,，、.]+$/, "") + "…" + open.reverse().join("") : t;
  };
  const enOk = (t) => /[A-Za-z0-9]\\?[A-Za-z]|\\uFFFD/.test(t) ? "" : t;
  const out = [];
  for (const sec of Array.from(doc.querySelectorAll("section"))) {
    const h2 = clean(sec.querySelector("h2")?.textContent);
    if (!/上映中|即將上映/.test(h2)) continue;
    for (const a of Array.from(sec.querySelectorAll('a[href^="/movies/"]'))) {
      const m = (a.getAttribute("href") || "").match(/^\\/movies\\/([^/]+)\\/$/);
      const title = uncut(clean(a.querySelector(".card-title, h3")?.textContent));
      if (!m || !title || out.some((x) => x.slug === m[1])) continue;
      const badges = Array.from(a.querySelectorAll(".badge")).map((e) => clean(e.textContent));
      out.push({
        slug: decodeURIComponent(m[1]),
        title,
        en: enOk(clean(a.querySelector("p")?.textContent)),
        rating: badges.find((b) => /級$/.test(b)) || "",
        runtime: Number((badges.find((b) => /分鐘$/.test(b)) || "").replace(/\\D/g, "") || 0),
        cinemaCount: Number((badges.find((b) => /間影城$/.test(b)) || "").replace(/\\D/g, "") || 0),
        comingSoon: /即將上映/.test(h2)
      });
    }
  }
  return out;
}
function parseTwMovieDay(doc) {
  const clean = (s) => String(s || "").replace(/\\s+/g, " ").trim();
  const uncut = (t) => {
    const pair = { "「": "」", "『": "』", "（": "）", "(": ")", "《": "》", "【": "】", "〈": "〉" };
    const open = [];
    for (const ch of Array.from(t)) {
      if (pair[ch]) open.push(pair[ch]);
      else if (open.length && ch === open[open.length - 1]) open.pop();
    }
    return open.length ? t.replace(/[\\s\\-–—:：,，、.]+$/, "") + "…" + open.reverse().join("") : t;
  };
  const enOk = (t) => /[A-Za-z0-9]\\?[A-Za-z]|\\uFFFD/.test(t) ? "" : t;
  let title = "", en = "", rating = "", runtime = 0, image = "", release = "", intro = "", director = "", cast = "";
  const names = (v) => (Array.isArray(v) ? v : v ? [v] : []).map((p) => clean(p && typeof p === "object" ? p.name : p)).filter(Boolean).slice(0, 8).join("、");
  const address = {};
  for (const el of Array.from(doc.querySelectorAll('script[type="application/ld+json"]'))) {
    try {
      const o = JSON.parse(el.textContent || "");
      if (o["@type"] !== "Movie") continue;
      title = clean(o.name);
      en = clean(o.alternateName);
      rating = clean(o.contentRating);
      runtime = Number((String(o.duration || "").match(/(\\d+)M/) || [])[1] || 0);
      release = (String(o.datePublished || "").match(/^\\d{4}-\\d{2}-\\d{2}/) || [""])[0];
      image = clean(typeof o.image === "string" ? o.image : o.image && (o.image.url || o.image[0]));
      intro = clean(o.description);
      director = names(o.director);
      cast = names(o.actor);
      for (const ev of o.subjectOf || []) {
        const loc = ev && ev.location;
        if (loc && loc.name && loc.address && loc.address.streetAddress) address[clean(loc.name)] = clean(loc.address.streetAddress);
      }
    } catch (_) {
    }
  }
  if (!title) title = clean(doc.querySelector("h1")?.textContent);
  title = uncut(title);
  en = enOk(en);
  const heading = Array.from(doc.querySelectorAll("h2")).map((e) => clean(e.textContent)).find((s) => /\\d{4}-\\d{2}-\\d{2}\\s*場次/.test(s)) || "";
  const date = (heading.match(/\\d{4}-\\d{2}-\\d{2}/) || [""])[0];
  const dates = date ? [date] : [];
  for (const a of Array.from(doc.querySelectorAll('a[href^="/movies/"]'))) {
    const m = (a.getAttribute("href") || "").match(/\\/(\\d{4}-\\d{2}-\\d{2})\\/$/);
    if (m && dates.indexOf(m[1]) < 0) dates.push(m[1]);
  }
  dates.sort();
  const cinemas = [];
  for (const sec of Array.from(doc.querySelectorAll("section[data-region]"))) {
    const city = clean(sec.querySelector("h3 a")?.textContent);
    for (const a of Array.from(sec.querySelectorAll('a[href^="/cinemas/"]'))) {
      const id = ((a.getAttribute("href") || "").match(/^\\/cinemas\\/([^/]+)\\/(?:\\d{4}-\\d{2}-\\d{2}\\/)?$/) || [])[1];
      const name = clean(a.querySelector(".card-title")?.textContent);
      if (!id || !name) continue;
      const place = clean(a.querySelector(".card-title + span, .text-sm")?.textContent);
      const versions = [];
      let cur = null;
      for (const sp of Array.from(a.querySelectorAll(".badge"))) {
        const txt = clean(sp.textContent);
        if (sp.classList.contains("font-mono")) {
          if (!/^(?:[01]\\d|2[0-3]):[0-5]\\d$/.test(txt)) continue;
          if (!cur) versions.push(cur = { label: "一般場", times: [] });
          if (cur.times.indexOf(txt) < 0) cur.times.push(txt);
        } else if (sp.classList.contains("badge-secondary")) {
          const label = txt || "一般場";
          cur = versions.find((v) => v.label === label) || null;
          if (!cur) versions.push(cur = { label, times: [] });
        }
      }
      if (!versions.some((v) => v.times.length)) continue;
      cinemas.push({
        id,
        name,
        city: city || place.split(" ")[0] || "",
        district: place.split(" ")[1] || "",
        address: address[name] || "",
        versions: versions.filter((v) => v.times.length)
      });
    }
  }
  return { title, en, rating, runtime, image, release, intro, director, cast, date, dates, cinemas };
}
{
  parseAtDay,
  parseAtRegion,
  parseEslite,
  parseFz15,
  parseLux,
  parseLuxFilm,
  parseNwac,
  parseNwacFilm,
  parseSpotHs,
  parseSpotMovie,
  parseTwDay,
  parseTwIndex,
  parseTwMovieDay,
  parseTwMovies
};
`;

  // src/platform.ts
  var current = null;
  function setPlatform(p) {
    current = p;
  }
  function platform() {
    if (!current) throw new Error("platform 尚未設定");
    return current;
  }

  // src/geo.ts
  var GEO = {
    "ambassador-bade": [24.97321, 121.30267],
    "ambassador-danshui": [25.17701, 121.42521],
    "ambassador-kaohsiung-caoya": [22.58866, 120.32235],
    "ambassador-kaohsiung-yida": [22.73066, 120.40039],
    "ambassador-linkou": [25.07366, 121.36897],
    "ambassador-pingtung": [22.66721, 120.49086],
    "ambassador-taipei-center": [25.04373, 121.50175],
    "ambassador-taipei-changchun": [25.05468, 121.53893],
    "ambassador-xinzhuang": [25.06403, 121.459],
    "at-t02a03": [25.04333, 121.54389],
    "at-t02a05": [25.04815, 121.54579],
    "at-t02a06": [25.07076, 121.61086],
    "at-t02c01": [25.01211, 121.53653],
    "at-t02d06": [25.08487, 121.54948],
    "at-t02e03": [25.02324, 121.42467],
    "at-t02e04": [25.06254, 121.4989],
    "at-t02f05": [24.98926, 121.53847],
    "at-t03301": [25.05105, 121.28944],
    "at-t03302": [24.99589, 121.23243],
    "at-t03303": [24.96152, 121.22381],
    "at-t03311": [25.00024, 121.30695],
    "at-t03312": [24.93558, 121.23779],
    "at-t03510": [24.81065, 121.02176],
    "at-t03804": [23.9844, 121.6036],
    "at-t03902": [24.70265, 121.74952],
    "at-t03904": [24.67403, 121.76852],
    "at-t03905": [24.75446, 121.75013],
    "at-t04404": [24.14282, 120.6743],
    "at-t04405": [24.16202, 120.69251],
    "at-t04424": [24.14139, 120.67243],
    "at-t04426": [24.27059, 120.57693],
    "at-t04427": [24.14227, 120.6781],
    "at-t04428": [24.14985, 120.67094],
    "at-t04501": [23.70126, 120.52882],
    "at-t04703": [23.95455, 120.57201],
    "at-t04901": [23.90914, 120.6877],
    "at-t04902": [23.97049, 120.97504],
    "at-t05502": [23.47599, 120.4397],
    "at-t06602": [22.99104, 120.2016],
    "at-t06623": [22.99252, 120.20093],
    "at-t06625": [23.18365, 120.25001],
    "at-t07704": [22.63088, 120.32393],
    "at-t07712": [22.60426, 120.30344],
    "at-t07726": [22.6228, 120.28871],
    "century-kaohsiung": [22.60892, 120.30169],
    "century-nangang": [25.05218, 121.60721],
    "century-ximen": [25.04445, 121.50298],
    "century-yonghe": [25.00899, 121.50921],
    "cmpc-ptcinema": [22.67084, 120.4899],
    "cmpc-wonderful": [25.04184, 121.50731],
    "eslite": [25.04507, 121.55914],
    "in89-chiayi": [23.47615, 120.45181],
    "in89-fengyuan": [24.24321, 120.7111],
    "in89-penghu": [23.57123, 119.57621],
    "in89-pier2": [22.62789, 120.28644],
    "in89-talee": [22.62154, 120.29834],
    "in89-taoyuan": [25.02592, 121.29401],
    "lux": [25.04468, 121.50706],
    "broadway-gongguan": [25.01211, 121.53653],
    // 百老匯影城公館店（羅斯福路四段200號）
    "fz15": [25.00956, 121.45605],
    // 府中15（以前是開眼的 at-t02e08）
    "tfai": [25.05648, 121.44681],
    // 國家影視聽中心（新莊區文藝路2號；以前是開眼的 at-t02e22，沿用那一筆的位置）
    "nwac": [22.6611, 120.2816],
    // 內惟藝術中心（馬卡道路，美術館園區西北側；大約位置）
    "miramar-dazhi": [25.08465, 121.5563],
    "showtimes-beigang": [23.56888, 120.29928],
    "showtimes-chiayi": [23.48297, 120.44888],
    "showtimes-dajudan": [25.03653, 121.55762],
    "showtimes-hualien": [23.98914, 121.60594],
    "showtimes-keelung": [25.12854, 121.75125],
    "showtimes-ks-dream": [22.6047, 120.3054],
    "showtimes-ks-gang": [22.77971, 120.30048],
    "showtimes-shulin": [24.99552, 121.42851],
    "showtimes-tainan": [22.94823, 120.21912],
    "showtimes-taitung": [22.76315, 121.13631],
    "showtimes-tc-front": [24.14005, 120.69114],
    "showtimes-tc-libo": [24.31975, 120.69633],
    "showtimes-tc-wenxin": [24.13078, 120.64631],
    "showtimes-tucheng": [24.97942, 121.44701],
    "showtimes-xinxin": [25.05058, 121.52502],
    "skcinemas-lionforest": [25.0385, 121.50634],
    "skcinemas-taichung": [24.16519, 120.64508],
    "skcinemas-tainan": [22.98894, 120.1975],
    "skcinemas-taoyuan": [25.01577, 121.21327],
    "skcinemas-tianmu": [25.11633, 121.5341],
    "spot-hs": [25.04518, 121.52921],
    "spot-taipei": [25.05634, 121.52278],
    "vscinemas-banciao": [25.01771, 121.47011],
    "vscinemas-hsinchu": [24.80342, 120.97109],
    "vscinemas-hsinchu-bigcity": [24.80624, 120.97651],
    "vscinemas-hualien": [23.96234, 121.60478],
    "vscinemas-jingzhan": [25.04837, 121.51967],
    "vscinemas-kaohsiung": [22.6114, 120.30549],
    "vscinemas-linkou": [25.07185, 121.36387],
    "vscinemas-muvie-taichung": [24.1643, 120.63776],
    "vscinemas-muvie-taipei": [25.02972, 121.56827],
    "vscinemas-nangang": [25.05998, 121.6156],
    "vscinemas-taichung": [24.16519, 120.64508],
    "vscinemas-taichung-ifg": [24.13837, 120.68985],
    "vscinemas-tainan": [22.99498, 120.20561],
    "vscinemas-tainan-focus": [22.99577, 120.21016],
    "vscinemas-tainan-nanfang": [22.99111, 120.23304],
    // 南紡購物中心（自動查詢誤抓到新竹，手動修正）
    "vscinemas-taoyuan": [25.02592, 121.29401],
    "vscinemas-taoyuan-tg": [25.02051, 121.30432],
    "vscinemas-toufen": [24.68901, 120.90402],
    "vscinemas-ximen": [25.04184, 121.50731],
    "vscinemas-xindian": [24.98476, 121.54243],
    "vscinemas-xinyi": [25.03594, 121.56173],
    "vscinemas-zhonghe": [25.00572, 121.47778]
  };

  // src/flows.ts
  var DATA_FLOWS = [
    { id: "meta", label: "場次與電影資料", what: "各影城場次、四大評分、海報、即將上映、影展", every: "每小時整點", lateH: 3 },
    { id: "boxoffice", label: "票房", what: "官方約每週二公布上一週的數字", every: "每小時檢查", lateH: 3 },
    { id: "community", label: "片刻評分", what: "清單上的片刻評分和貼文數；電影頁裡的是即時的", every: "每 30 分鐘", lateH: 2 },
    { id: "ratings", label: "歷年電影評分", what: "年度排行裡舊片的四大評分，分批補齊", every: "每 6 小時", lateH: 14 },
    { id: "backup-user", label: "使用者資料備份", what: "評分、貼文、看過的片、特典、收藏、帳號", every: "每天凌晨 4 點", lateH: 30, admin: true },
    { id: "backup", label: "電影資料備份", what: "場次、評分總表、影展劇照", every: "每週一凌晨 3 點", lateH: 24 * 8.5, admin: true },
    { id: "app-live", label: "手機 App 換新版", what: "把網站跑滿 6 小時的程式放給手機 App；沒有新的就不放", every: "每天清晨 5 點", lateH: 24 * 8, admin: true, own: true },
    { id: "mac", label: "Mac Mini 官網場次", what: "秀泰、新光、威秀和十幾間擋雲端機房的影城官網（從站長的 Mac Mini 讀；點進去看每一間）", every: "每小時", lateH: 3, admin: true, own: true }
  ];
  var flowLate = (f, ok, now) => now - ok > f.lateH * 36e5;

  // src/event-name.ts
  var EVENT_WORD = "(?:台詞應援場|海報特別場|粉絲特典場|海報場|特典場|特別場|特殊場|特映場|特別放映|粉絲場|應援場|加映場|限定場|優先場|搶先場|口碑場)";
  var EVENT_FEAST = "(?:聖誕|耶誕|跨年|元旦|新年)";
  var EVENT_NAME = "(?:" + EVENT_FEAST + "*" + EVENT_WORD + ")";
  var EVENT_EVE = "(?:" + EVENT_FEAST + "+(?:倒數|跑趴|派對)?場)";
  var EVENT_DAY = EVENT_FEAST + "[\\u4e00-\\u9fff]{0,4}?場";
  var EVENT_HEAD = new RegExp("^\\s*[【\\[(（]?" + EVENT_NAME + "[】\\])）]?\\s*[-－–—:：_＿｜|]?\\s*");
  var EVENT_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]+(?:20\\d\\d\\s*年?\\s*)?" + EVENT_FEAST + "+(?=[\\s\\-－–—:：_＿｜|【\\[(（]))?[\\s\\-－–—:：_＿｜|]*[【\\[(（]?(?:20\\d\\d\\s*年?\\s*(?=" + EVENT_FEAST + "))?(?:第\\s*[一二三四五六七八九十\\d]+\\s*[週周])?" + EVENT_NAME + "[】\\])）]?(?:\\s*最終[回場])?\\s*$");
  var EVE_HEAD = new RegExp("^\\s*(?:[【\\[(（]" + EVENT_EVE + "[】\\])）]\\s*[-－–—:：_＿｜|]?|" + EVENT_EVE + "(?:\\s*[-－–—:：_＿｜|]|\\s))\\s*");
  var EVE_TAIL = new RegExp("(?:[\\s\\-－–—:：_＿｜|]*[【\\[(（]" + EVENT_EVE + "[】\\])）]|[\\s\\-－–—:：_＿｜|]+" + EVENT_EVE + ")\\s*$");
  var stripEventWords = (title) => {
    const t = String(title || "").replace(EVENT_HEAD, "").replace(EVENT_TAIL, "").replace(EVE_HEAD, "").replace(EVE_TAIL, "").trim();
    return Array.from(t).length >= 2 ? t : String(title || "");
  };

  // src/at-list.ts
  var AT_BUILTIN = [
    ["t02a03", "a02", "微風影城", "台北市松山區復興南路一段39號(微風廣場8樓)"],
    ["t02a05", "a02", "總督影城", "台北市松山區長安東路二段219號5樓之1"],
    ["t02a06", "a02", "哈拉影城", "台北市內湖區康寧路三段72號"],
    ["t02d06", "a02", "美麗新大直皇家影城", "台北市中山區北安路780號B2"],
    ["t02e03", "a02", "新莊鴻金寶麻吉影城", "新北市新莊區民安路188巷5號"],
    ["t02e04", "a02", "三重天台戲院", "新北市三重區重新路二段78號4樓"],
    ["t02f05", "a02", "景美佳佳戲院", "台北市文山區羅斯福路六段403號"],
    ["t03301", "a03", "美麗新台茂影城", "桃園市蘆竹區南崁路一段112號7樓"],
    ["t03302", "a03", "星橋國際影城", "桃園市中壢區中園路二段501號5樓"],
    ["t03303", "a03", "威尼斯影城", "桃園市中壢區九和一街48號3樓之2"],
    ["t03311", "a03", "桃園光影文化館", "桃園市桃園區埔新路12號"],
    ["t03312", "a03", "中壢光影電影館", "桃園市中壢區龍清街116巷31號"],
    ["t04404", "a04", "日日新影城", "台中市中區中華路一段58號"],
    ["t04405", "a04", "親親戲院", "台中市北區北屯路14號"],
    ["t04424", "a04", "全球影城", "台中市西區中華路一段1-1號"],
    ["t04426", "a04", "時代數位3D影城", "台中市清水區光復街65號3樓"],
    ["t04427", "a04", "中山73影視藝文空間", "台中市中區中山路73號"],
    ["t04428", "a04", "王牌映画影城", "台中市西區臺灣大道二段459號17-18-19樓"],
    ["t04703", "a47", "員林影城", "彰化縣員林市南昌路39號3樓"],
    ["t04501", "a45", "環球中華影城", "雲林縣斗六市雲林路二段19號"],
    ["t04901", "a49", "南投戲院", "南投縣南投市大同街87號"],
    ["t04902", "a49", "埔里山明影城", "南投縣埔里鎮中山路二段289號5樓"],
    ["t05502", "a05", "嘉年華戲院", "嘉義市西區中山路615號"],
    ["t06602", "a06", "南台電影城", "台南市中西區友愛街317號"],
    ["t06623", "a06", "全美戲院", "台南市中西區永福路二段187號"],
    ["t06625", "a06", "麻豆戲院", "台南市麻豆區興中路106號"],
    ["t07704", "a07", "高雄環球影城", "高雄市苓雅區大順三路108號"],
    ["t07712", "a07", "台鋁影城", "高雄市前鎮區忠勤路8號"],
    ["t07726", "a07", "高雄市電影館", "高雄市鹽埕區河西路10號"],
    ["t03902", "a39", "宜蘭日新戲院", "宜蘭縣羅東鎮中山西街17-1號"],
    ["t03904", "a39", "日新戲院-統一廳", "宜蘭縣羅東鎮公園路100號3樓"],
    ["t03905", "a39", "新月豪華影城", "宜蘭縣宜蘭市民權路二段38巷6號"],
    ["t03804", "a38", "花蓮鐵道電影院", "花蓮縣花蓮市中山路71號"]
  ];
  var AT_COVERED = new Set("t02c01 t03510 t02a01 t02a08 t02a09 t02a11 t02a12 t02a13 t02b01 t02b03 t02b05 t02b06 t02b07 t02b08 t02b14 t02b16 t02d02 t02d03 t02d04 t02d05 t02d20 t02e07 t02e10 t02e11 t02e12 t02e13 t02e15 t02e17 t02e18 t02e20 t02e21 t02g04 t03304 t03307 t03308 t03315 t03317 t03505 t03508 t03701 t03801 t03803 t04401 t04402 t04407 t04409 t04410 t04411 t04412 t04413 t04504 t05504 t05505 t06607 t06609 t06610 t06611 t06628 t06902 t07702 t07703 t07705 t07707 t07708 t07728 t07729 t07730 t08701 t08703 t08902".split(" "));
  var AT_SKIP = /* @__PURE__ */ new Set(["t07727", "t07731", "t02e08", "t02e22"]);
  var AT_REGIONS = {
    a01: "基隆市",
    a02: "台北市",
    a03: "桃園市",
    a35: "新竹市",
    a37: "苗栗縣",
    a04: "台中市",
    a47: "彰化縣",
    a45: "雲林縣",
    a49: "南投縣",
    a05: "嘉義市",
    a06: "台南市",
    a07: "高雄市",
    a39: "宜蘭縣",
    a38: "花蓮縣",
    a89: "台東縣",
    a87: "屏東縣",
    a69: "澎湖縣",
    a68: "金門縣"
  };

  // src/core.ts
  function notifyEndPick(p) {
    const fav = p.endFav !== void 0 ? !!p.endFav : p.endScope === "fav";
    return { fav, cities: p.endFav === void 0 && p.endScope === "fav" ? [] : p.endCities || [] };
  }
  function notifyEvPick(p, favN) {
    return { fav: p.evFav !== false && favN > 0, cities: p.evCities || [] };
  }
  function notifyScope({ fav, cities: cs }) {
    const ct = cs.length > 3 ? `${cs.slice(0, 2).join("、")}等 ${cs.length} 個縣市` : cs.join("、");
    return [fav ? "收藏影城" : "", ct].filter(Boolean).join("＋") || "全台";
  }
  function notifyPayload(s) {
    const p = notifyPrefs(s);
    const pick = notifyEndPick(p);
    const scope = pick.fav && pick.cities.length ? "mix" : pick.fav ? "fav" : pick.cities.length ? "city" : "all";
    return {
      prefs: Object.fromEntries(NOTIFY_KINDS.map((k) => [k.id, !!p[k.id]])),
      // 收藏影城只有開了「收藏影城開始放映時」「有特別場時」或「收藏影城每週新片」才傳
      opt: { fmts: (p.fmts || []).filter((f) => FORMATS.indexOf(f) >= 0), preDays: p.preDays || 3, quiet: notifyQuiet(p), cinemas: p.favc || p.ev || p.cweek ? s.favorites.slice(0, 80) : [], ev: p.ev ? notifyEvPick(p, s.favorites.length) : { fav: false, cities: [] } },
      endCfg: { max: Math.min(30, Math.max(1, p.endMax || 3)), scope, cities: pick.cities, cinemas: pick.fav ? s.favorites.slice(0, 80) : [] },
      favs: notifyFavs(s),
      ppl: p.ppl ? (s.favPeople || []).slice(0, 200).map((x) => ({ id: x.id, n: x.name })) : [],
      // 收藏影人：開著「收藏的影人有新片」才傳
      d: deviceId()
      // 這台裝置的匿名代號：站長處理了這台送出的意見回饋時，才知道要通知哪一台
    };
  }
  var NOTIFY_KINDS = [
    { id: "open", label: "開放場次時", group: "fav" },
    { id: "pre", label: "上映前提醒", group: "fav" },
    { id: "rel", label: "上映時", group: "fav" },
    { id: "favc", label: "收藏影城開始放映時", group: "fav" },
    { id: "ev", label: "有特別場時", group: "fav" },
    { id: "fmt", label: "特殊廳有場次時", group: "fav" },
    { id: "rate", label: "評分出爐時", group: "fav" },
    { id: "end", label: "快下檔時", group: "fav" },
    { id: "fest", label: "收藏的影展開始時", group: "fav" },
    { id: "ppl", label: "收藏的影人有新片", group: "fav" },
    { id: "cweek", label: "收藏影城每週新片", group: "all" },
    { id: "week", label: "全台每週新片", group: "all" },
    { id: "flist", label: "影展片單公布時", group: "all" },
    { id: "news", label: "站長公告", group: "all" },
    { id: "reply", label: "有人回覆、提到我時", group: "social" },
    { id: "admin", label: "有新的檢舉或意見回饋時", group: "admin" },
    { id: "follow", label: "有人追蹤我時", group: "social" }
  ];
  var NOTIFY_PRE_STEPS = [1, 3, 7];
  var notifyPrefs = (s) => ({ open: true, rel: true, end: true, fest: true, favc: true, ev: true, fmt: false, pre: true, rate: false, week: false, flist: false, cweek: false, reply: true, follow: true, admin: true, news: true, ppl: true, ...s.notify || {} });
  var notifyQuiet = (p) => ({ on: false, from: p.quietFrom ?? 22, to: p.quietTo ?? 9 });
  var notifyFavs = (s) => {
    const list = [...s.favMovies || [], ...notifyPrefs(s).watch !== false ? s.watch || [] : []];
    const all = favJoin(list), tt = (f) => !f.fest && /^tt\d+$/.test(f.fid || "");
    return favUniq(all).slice(0, 400).map((f) => {
      if (f.fest) return { key: f.key, title: f.title, fest: { id: f.fest.id, name: f.fest.name } };
      const same = favSame(f), g = tt(f) ? f : all.find((o) => tt(o) && same(o)), y = g ? favYear(g, g.fid) : 0;
      const p = favPart(f.title), free = p.event && f.key === favBase(f) && !all.some((o) => o.key === p.plain && !same(o));
      return { key: free ? p.plain : f.key, title: stripEventWords(f.title), ...g ? { fid: g.fid, ...y ? { y } : {} } : {} };
    });
  };
  var MAPS_LABEL = { apple: "Apple 地圖", google: "Google 地圖" };
  function mapsUrl(name, address, app = "apple", short = false) {
    if (short) return `https://${app === "google" ? "maps.google.com" : "maps.apple.com"}/?q=${encodeURIComponent(name)}`;
    if (app === "google")
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([name, address].filter(Boolean).join(" "))}`;
    return `https://maps.apple.com/?q=${encodeURIComponent(name)}${address ? "&address=" + encodeURIComponent(address) : ""}`;
  }
  var TW = "https://twshowtimes.com";
  var UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
  var FZ15_URL = "https://www.fuzhong15.ntpc.gov.tw/xcmovie?xsmsid=0M361641875264878260";
  var EXTRA = [
    {
      id: "eslite",
      name: "誠品電影院",
      city: "台北市",
      district: "信義區",
      source: "eslite",
      url: "https://meet.eslite.com/tw/tc/gallery/movieschedule/201803020001",
      address: "台北市信義區菸廠路80號B1",
      aliases: "誠品 松菸"
    },
    {
      id: "spot-hs",
      name: "光點華山電影館",
      city: "台北市",
      district: "中正區",
      source: "spot-hs",
      url: "https://www.spot-hs.org.tw/movie/schedule.html",
      address: "台北市中正區八德路一段1號",
      aliases: "光點 華山"
    },
    {
      id: "spot-taipei",
      name: "光點台北（台北之家）",
      city: "台北市",
      district: "中山區",
      source: "spot-taipei",
      url: "https://www.spot.org.tw/schedule/schedule_one.html",
      address: "台北市中山區中山北路二段18號",
      aliases: "光點 台北之家 spot"
    },
    {
      id: "lux",
      name: "樂聲影城",
      city: "台北市",
      district: "萬華區",
      source: "lux",
      url: "https://www.luxcinema.com.tw/web/2020.php?type=ShowTimes",
      address: "台北市萬華區武昌街二段",
      aliases: "樂聲 lux 西門 西門町 電影街"
    },
    {
      id: "nwac",
      name: "內惟戲院（內惟藝術中心）",
      city: "高雄市",
      district: "鼓山區",
      source: "nwac",
      url: "https://www.nwac.org.tw/tw/movie-showings",
      address: "高雄市鼓山區馬卡道路329號",
      aliases: "內惟 內惟藝術中心 藝術中心 高美館 美術館 nwac"
    },
    {
      id: "fz15",
      name: "府中15",
      city: "新北市",
      district: "板橋區",
      source: "fz15",
      url: FZ15_URL,
      address: "新北市板橋區府中路15號B1",
      aliases: "府中 府中15 紀錄片放映院 新北市電影館 板橋"
    },
    {
      // 場次通沒收（只有竹北店）、開眼也沒有場次：讀官網的公開資料（影城 → 片單 → 日期 → 場次）
      id: "broadway-gongguan",
      name: "百老匯影城公館店",
      city: "台北市",
      district: "中正區",
      source: "broadway",
      url: "https://www.broadway-cineplex.com.tw/",
      address: "台北市中正區羅斯福路四段200號4樓",
      aliases: "百老匯 broadway 公館 台大"
    },
    {
      // 開眼、場次通都沒有：節目日曆只接受台灣的連線，由站長的 Mac Mini 讀（tools/mac/vs.applescript 的 tfaiCal，解析 tools/mac-sites.mjs 的 tfai），資料流程放進 official.json
      id: "tfai",
      name: "國家影視聽中心",
      city: "新北市",
      district: "新莊區",
      source: "tfai",
      url: "https://www.tfai.org.tw/zh/program/calendar",
      address: "新北市新莊區文藝路2號",
      aliases: "國家影視聽中心 國家電影及視聽文化中心 影視聽中心 電影中心 tfai 新莊 副都心"
    }
  ];
  var REGIONS = [
    ["北部", ["台北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣", "宜蘭縣"]],
    ["中部", ["苗栗縣", "台中市", "彰化縣", "南投縣", "雲林縣"]],
    ["南部", ["嘉義市", "嘉義縣", "台南市", "高雄市", "屏東縣"]],
    ["東部", ["花蓮縣", "台東縣"]],
    ["離島", ["澎湖縣", "金門縣", "連江縣"]]
  ];
  var CINEMA_ALIAS = [
    [/威秀|MUVIE/i, "vieshow 威秀"],
    [/MUVIE/i, "muvie"],
    [/秀泰/, "showtime 秀泰"],
    [/國賓/, "ambassador 國賓"],
    [/新光影城/, "sk skcinema 新光三越"],
    [/in89/i, "in89 豪華"],
    [/台北西門威秀|國賓大戲院|喜樂時代影城今日店|台北真善美|新光影城台北獅子林|樂聲/, "西門 西門町 電影街"],
    [/台北信義威秀|台北松仁|大巨蛋秀泰|誠品電影院/, "信義 信義商圈 101"],
    [/大巨蛋/, "巨蛋 松菸"],
    [/京站/, "台北車站 北車 轉運站 qsquare"],
    [/美麗華大直|美麗新大直/, "大直 摩天輪 內湖"],
    [/微風影城/, "微風廣場 breeze"],
    [/南港LaLaport/i, "lalaport 南港車站"],
    [/喜樂時代影城南港/, "citylink 南港車站"],
    [/百老匯影城公館/, "公館 台大"],
    [/欣欣秀泰/, "林森北路 欣欣百貨"],
    [/長春國賓/, "長春路"],
    [/大遠百/, "遠百 遠東百貨"],
    [/板橋大遠百/, "板橋車站 megacity 新板"],
    [/中和環球/, "global mall 環球購物中心"],
    [/林口MITSUI/i, "三井 outlet"],
    [/新店裕隆城/, "裕隆城 大坪林"],
    [/TIGER CITY/i, "老虎城 七期"],
    [/台中大遠百/, "top city 七期"],
    [/台中站前秀泰/, "台中車站 火車站"],
    [/麗寶/, "麗寶樂園 outlet"],
    [/新光影城台中中港/, "中港 台灣大道"],
    [/南紡/, "南紡購物中心"],
    [/台南大遠百/, "公園路"],
    [/夢時代/, "dream mall 統一夢時代"],
    [/草衙道/, "skm park 大魯閣"],
    [/義大/, "義大世界 義大遊樂世界"],
    [/駁二/, "pier2 駁二藝術特區"],
    [/大立/, "大立百貨"],
    [/新竹巨城/, "big city 遠東巨城"],
    [/統領/, "統領百貨"],
    [/桃知道/, "桃園車站"],
    [/青埔/, "華泰 高鐵桃園 outlet"],
    [/台茂/, "台茂購物中心 南崁"]
  ];
  var searchNorm = (t) => String(t || "").normalize("NFKC").toLowerCase().replace(/臺/g, "台").replace(/[\s_\-・·]/g, "");
  function searchCinemas(list, q) {
    const k = searchNorm(q);
    if (!k) return [];
    const hits = [];
    list.forEach((c, i) => {
      const name = searchNorm(c.name);
      const alias = searchNorm(`${c.aliases || ""} ${CINEMA_ALIAS.filter((r) => r[0].test(c.name)).map((r) => r[1]).join(" ")} ${c.id}`);
      const rank = name === k ? 0 : name.indexOf(k) === 0 ? 1 : name.indexOf(k) > 0 ? 2 : alias.indexOf(k) >= 0 ? 3 : searchNorm(c.district).indexOf(k) >= 0 ? 4 : searchNorm(c.city).indexOf(k) >= 0 ? 5 : -1;
      if (rank >= 0) hits.push({ c, rank, i });
    });
    return hits.sort((a, b) => a.rank - b.rank || a.i - b.i).map((h) => h.c);
  }
  var CITY_ORDER = [
    "基隆市",
    "台北市",
    "新北市",
    "桃園市",
    "新竹市",
    "新竹縣",
    "苗栗縣",
    "台中市",
    "彰化縣",
    "南投縣",
    "雲林縣",
    "嘉義市",
    "嘉義縣",
    "台南市",
    "高雄市",
    "屏東縣",
    "宜蘭縣",
    "花蓮縣",
    "台東縣",
    "澎湖縣",
    "金門縣",
    "連江縣"
  ];
  var AD_STEPS = [0, 10, 15, 20];
  var ADS_NOTE = "依《電影法施行細則》，戲院每場正片前的廣告與預告合計原則上是 9 分鐘（預告片可以再多放），所以預設預留 10 分鐘。各戲院實際長度不同，可以自己調整。";
  var WEEK = ["日", "一", "二", "三", "四", "五", "六"];
  var todayTPE = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
  var nowHM = () => new Date(Date.now() + 8 * 36e5).toISOString().slice(11, 16);
  var addDays = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  var weekday = (d) => WEEK[(/* @__PURE__ */ new Date(d + "T00:00:00Z")).getUTCDay()];
  var isLate = (t) => t < "05:00";
  var showDay = (_source, date, time) => isLate(time) ? addDays(date, 1) : date;
  var lateIsTonight = (_source, time) => isLate(time);
  var showOver = (date, time) => tpeDate(showDay("", date, time), time).getTime() <= Date.now();
  var lastNight = () => isLate(nowHM()) ? addDays(todayTPE(), -1) : "";
  var nightShort = (date) => {
    const d = addDays(date, 1);
    return `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))} 凌晨`;
  };
  var nightLong = (date) => {
    const d = addDays(date, 1);
    return `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}（${weekday(d)}）凌晨`;
  };
  var showWhen = (date, time) => isLate(time) ? `${nightLong(date)} ${time}` : `${dateLabel(date).replace(/ .*$/, "")} ${time}`;
  var lateTimes = (list) => (list || []).flatMap((m) => (m.versions || []).flatMap((v) => v.times)).filter(isLate);
  var dayTimes = (list) => (list || []).some((m) => (m.versions || []).some((v) => v.times.some((t) => !isLate(t))));
  function pickLate(list, late) {
    if (list.every((m) => m.versions.every((v) => v.times.every((t) => isLate(t) === late)))) return list;
    return list.map((m) => ({ ...m, versions: m.versions.map((v) => ({ ...v, times: v.times.filter((t) => isLate(t) === late) })).filter((v) => v.times.length) })).filter((m) => m.versions.length);
  }
  function joinDays(a, b) {
    if (!b.length) return a;
    const out = a.map((m) => ({ ...m, versions: m.versions.slice() }));
    for (const m of b) {
      const same = out.find((x) => x.title === m.title);
      if (!same) {
        out.push({ ...m, versions: m.versions.slice() });
        continue;
      }
      for (const v of m.versions) {
        const k = same.versions.findIndex((x) => x.label === v.label);
        if (k < 0) same.versions.push(v);
        else same.versions[k] = { ...same.versions[k], times: Array.from(/* @__PURE__ */ new Set([...same.versions[k].times, ...v.times])).sort() };
      }
    }
    return out;
  }
  function lateHome(schedules) {
    const days = Object.keys(schedules).filter((d) => lateTimes(schedules[d]).length);
    if (!days.length) return schedules;
    const out = { ...schedules };
    for (const d of days) out[d] = pickLate(schedules[d], false);
    for (const d of days) {
      const p = addDays(d, -1);
      out[p] = joinDays(out[p] || [], pickLate(schedules[d], true));
    }
    for (const d of days) if (!out[d].length) delete out[d];
    return out;
  }
  var TW_NIGHT = /^vscinemas-/;
  var twOwnDay = (id) => !TW_NIGHT.test(id);
  var aliveDay = (d, list) => d >= todayTPE() || d === lastNight() && lateTimes(list).some((t) => !showOver(d, t));
  function dateLabel(d) {
    const [, m, dd] = d.split("-").map(Number);
    const t = todayTPE();
    const tag = d === t ? " 今天" : d === addDays(t, 1) ? " 明天" : d === addDays(t, 2) ? " 後天" : "";
    return `${m}/${dd}（${weekday(d)}）${tag}`;
  }
  function tpeDate(date, time) {
    return /* @__PURE__ */ new Date(`${date}T${time}:00+08:00`);
  }
  var fmtShow = (dt) => fmt(dt).replace(/(?=0[0-4]:\d\d$)/, "凌晨 ");
  function fmt(dt) {
    const s = new Date(dt.getTime() + 8 * 36e5).toISOString();
    const d = s.slice(0, 10);
    return `${d.replace(/-/g, "/")}（${weekday(d)}）${s.slice(11, 16)}`;
  }
  var settingsStored = false;
  var CINEMA_MOVED = { "at-t02e08": "fz15", "at-t02e22": "tfai" };
  async function loadSettings() {
    const def = { favorites: ["vscinemas-xinyi", "eslite", "spot-hs", "spot-taipei"], ads: 10 };
    try {
      const json = await platform().loadSettingsJSON();
      settingsStored = !!json;
      const s = json ? { ...def, ...JSON.parse(json) } : def;
      let alias = cinemaAlias;
      if (!alias) {
        try {
          alias = JSON.parse(platform().cacheGet("cinema-alias.json") || "{}") || {};
        } catch (_) {
          alias = {};
        }
      }
      alias = { ...CINEMA_MOVED, ...alias || {} };
      if (alias && s.favorites.some((id) => alias[id])) s.favorites = s.favorites.map((id) => alias[id] || id).filter((id, i, all) => all.indexOf(id) === i);
      if (s.favIssuers && s.favIssuers.length) s.favIssuers = issuersNow(s.favIssuers);
      return s;
    } catch (_) {
      return def;
    }
  }
  var settingsSavedHook = null;
  function setSettingsSavedHook(fn) {
    settingsSavedHook = fn;
  }
  function saveSettings(s) {
    platform().saveSettingsJSON(JSON.stringify(s, null, 1));
    if (settingsSavedHook) {
      try {
        settingsSavedHook(s);
      } catch (_) {
      }
    }
  }
  var DEFAULT_FAVORITES = ["vscinemas-xinyi", "eslite", "spot-hs", "spot-taipei"];
  function syncPick(s) {
    return { favorites: s.favorites, favMovies: s.favMovies || [], watch: (s.watch || []).map(watchSlim), favPub: { m: !!(s.favPub || {}).m, c: !!(s.favPub || {}).c, i: !!(s.favPub || {}).i, p: !!(s.favPub || {}).p }, favIssuers: s.favIssuers || [], favPeople: s.favPeople || [], favShows: s.favShows || [], watchShows: s.watchShows || [], ads: s.ads, ...s.maps ? { maps: s.maps } : {}, ...s.notify ? { notify: s.notify } : {}, plans: s.plans || [], afterOff: !!s.afterOff, calPlain: !!s.calPlain };
  }
  var PLAN_AFTER = 30 * 6e4;
  var PLAN_WITHIN = 7 * 864e5;
  var PLAN_KEEP = 14 * 864e5;
  var PLAN_SHOW = 3;
  function addWatchPlan(s, p, now = Date.now()) {
    if (s.afterOff) return;
    const list = (s.plans || []).filter((x) => x.e > now - PLAN_KEEP && !(x.t === p.t && x.s === p.s));
    s.plans = [p, ...list].slice(0, 30);
  }
  var tpeDay = (ms) => new Date(ms + 8 * 36e5).toISOString().slice(0, 10);
  function openPlans(s, now = Date.now()) {
    if (s.afterOff) return [];
    return (s.plans || []).filter((x) => x.e + PLAN_AFTER <= now && now - x.e <= PLAN_WITHIN && !x.off).sort((a, b) => b.e - a.e);
  }
  function duePlans(s, now = Date.now()) {
    const day = (ms) => Date.parse(tpeDay(ms));
    const latest = {}, keyOf = (x) => normTitle(baseTitle(x.t));
    for (const x of s.plans || []) if (x.e + PLAN_AFTER <= now) latest[keyOf(x)] = Math.max(latest[keyOf(x)] || 0, x.s);
    return openPlans(s, now).filter((x) => x.s === latest[keyOf(x)] && (!x.sh || day(now) - day(x.sh) < PLAN_SHOW * 864e5));
  }
  function planWhen(p) {
    const d = new Date(p.s + 8 * 36e5);
    const day = d.toISOString().slice(0, 10);
    return { day, tm: d.toISOString().slice(11, 16), label: `${d.getUTCMonth() + 1}/${d.getUTCDate()}（${"日一二三四五六"[d.getUTCDay()]}）${d.getUTCHours() < 5 ? "凌晨 " : ""}${d.toISOString().slice(11, 16)}` };
  }
  function calEventTitle(title, s) {
    const t = String(title || "").trim();
    return s.calPlain || /^《.*》$/.test(t) ? t : `《${t}》`;
  }
  function okFavPeople(list) {
    const out = [];
    for (const x of Array.isArray(list) ? list : []) {
      const id = Number(x && x.id), name = String(x && x.name || "").slice(0, 60);
      if (!Number.isInteger(id) || id <= 0 || !name || out.some((y) => y.id === id)) continue;
      const img = /^\/[\w.-]+$/.test(String(x.img || "")) ? String(x.img) : "";
      out.push({ id, name, ...x.orig ? { orig: String(x.orig).slice(0, 60) } : {}, ...img ? { img } : {}, at: Number(x.at) || 0 });
      if (out.length >= 200) break;
    }
    return out;
  }
  var SHOWS_MAX = 200;
  function okShows(list) {
    const out = [];
    for (const x of Array.isArray(list) ? list : []) {
      const id = Number(x && x.id), t = String(x && x.t || "").slice(0, 100);
      if (!Number.isInteger(id) || id <= 0 || id > 999999999 || !t || isTv(t) || out.some((y2) => y2.id === id)) continue;
      const p = /^\/[\w.-]+$/.test(String(x.p || "")) ? String(x.p) : "", y = Number(x.y) || 0;
      out.push({ id, t, ...p ? { p } : {}, ...y > 1900 && y < 2200 ? { y } : {}, ...x.a ? { a: 1 } : {}, at: Number(x.at) || 0 });
      if (out.length >= SHOWS_MAX) break;
    }
    return out;
  }
  function syncApply(s, r) {
    const out = { ...s };
    if (Array.isArray(r.favorites)) out.favorites = r.favorites.filter((x) => typeof x === "string");
    if (Array.isArray(r.favMovies)) out.favMovies = r.favMovies.filter((f) => f && typeof f.key === "string" && typeof f.title === "string");
    if (Array.isArray(r.watch)) {
      const had = {};
      for (const f of s.watch || []) had[f.key] = f;
      out.watch = r.watch.filter((f) => f && typeof f.key === "string" && typeof f.title === "string").slice(0, WATCH_MAX).map((f) => had[f.key] ? { ...had[f.key], ...f, poster: had[f.key].poster, en: had[f.key].en } : f);
    }
    if (r.favPub && typeof r.favPub === "object") out.favPub = { m: !!r.favPub.m, c: !!r.favPub.c, i: !!r.favPub.i, p: !!r.favPub.p };
    if (Array.isArray(r.favIssuers)) out.favIssuers = issuersNow(r.favIssuers.filter((x) => typeof x === "string"));
    if (Array.isArray(r.favPeople)) out.favPeople = okFavPeople(r.favPeople);
    if (Array.isArray(r.favShows)) out.favShows = okShows(r.favShows);
    if (Array.isArray(r.watchShows)) out.watchShows = okShows(r.watchShows);
    if (typeof r.ads === "number") out.ads = r.ads;
    if (r.maps === "apple" || r.maps === "google") out.maps = r.maps;
    if (r.notify && typeof r.notify === "object") out.notify = r.notify;
    if (Array.isArray(r.plans)) out.plans = r.plans.filter((x) => x && typeof x.t === "string" && typeof x.s === "number" && typeof x.e === "number");
    if (typeof r.afterOff === "boolean") out.afterOff = r.afterOff;
    if (typeof r.calPlain === "boolean") out.calPlain = r.calPlain;
    return out;
  }
  function syncMerge(local, r) {
    const uniq = (list, key) => list.filter((x, i) => list.findIndex((y) => key(y) === key(x)) === i);
    const untouched = local.favorites.length === DEFAULT_FAVORITES.length && local.favorites.every((x, i) => x === DEFAULT_FAVORITES[i]);
    const remote = syncApply(local, r);
    return {
      ...remote,
      favorites: Array.isArray(r.favorites) ? uniq([...remote.favorites, ...untouched ? [] : local.favorites], (x) => x) : local.favorites,
      favMovies: favJoin(remote.favMovies, local.favMovies),
      watch: favJoin(remote.watch, local.watch).slice(0, WATCH_MAX),
      favIssuers: issuersNow([...remote.favIssuers || [], ...local.favIssuers || []]),
      favPeople: uniq([...remote.favPeople || [], ...local.favPeople || []], (x) => String(x.id)),
      favShows: uniq([...remote.favShows || [], ...local.favShows || []], (x) => String(x.id)).slice(0, SHOWS_MAX),
      watchShows: uniq([...remote.watchShows || [], ...local.watchShows || []], (x) => String(x.id)).slice(0, SHOWS_MAX)
    };
  }
  var SYNC_ONE = ["ads", "maps", "notify", "favPub", "afterOff", "calPlain"];
  var syncSig = (x) => JSON.stringify(x, (_, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v) || "";
  function syncRead(s, r = {}, mt = r.mt) {
    return JSON.parse(JSON.stringify({ ...syncPick(syncApply(s, { ...syncPick(s), ...r })), ...mt ? { mt } : {} }));
  }
  var rowAt = (x) => Number(x.at) || 0;
  var syncFilm = (a, b) => {
    if (!a.fest !== !b.fest) return false;
    if (rowAt(a) && a.at === b.at && a.title === b.title) return true;
    const id = favFid(a), bare = (f) => f.key.replace(SLOT, "");
    return a.key === b.key ? !favApart(a, b) : !a.fest && bare(a) === bare(b) && !!id && id === favFid(b);
  };
  function syncList(base, mine, theirs, same, front, both) {
    if (syncSig(theirs) === syncSig(base)) return mine;
    if (syncSig(mine) === syncSig(base)) return theirs;
    const find = (l, x) => l.find((y) => same(y, x)), later = (x, b) => rowAt(x) > rowAt(b);
    const kept = [];
    for (const t of theirs) {
      const b = find(base, t), m = find(mine, t);
      if (!m) {
        if (!b || later(t, b)) kept.push(t);
        continue;
      }
      kept.push(!b ? t : both ? both(b, m, t) : syncSig(t) === syncSig(b) ? m : t);
    }
    const add = mine.filter((m) => {
      if (find(theirs, m)) return false;
      const b = find(base, m);
      return !b || later(m, b);
    });
    return front ? [...add, ...kept] : [...kept, ...add];
  }
  var planBoth = (b, m, t) => {
    const out = { ...t };
    for (const k of ["e", "c", "sh", "off", "m"]) if (syncSig(m[k]) !== syncSig(b[k])) {
      if (m[k] === void 0) delete out[k];
      else out[k] = m[k];
    }
    return out;
  };
  function syncJoin(base, mine, theirs, theirsAt) {
    const id = (a, b) => a === b, films = (k, max) => favJoin(syncList(base[k] || [], mine[k] || [], theirs[k] || [], syncFilm, true)).slice(0, max);
    const out = {
      ...theirs,
      favorites: syncList(base.favorites, mine.favorites, theirs.favorites, id, false),
      favMovies: films("favMovies", 200),
      watch: films("watch", WATCH_MAX),
      favIssuers: issuersNow(syncList(base.favIssuers || [], mine.favIssuers || [], theirs.favIssuers || [], id, false)),
      favPeople: syncList(base.favPeople || [], mine.favPeople || [], theirs.favPeople || [], (a, b) => a.id === b.id, false).slice(0, 200),
      favShows: syncList(base.favShows || [], mine.favShows || [], theirs.favShows || [], (a, b) => a.id === b.id, true).slice(0, SHOWS_MAX),
      watchShows: syncList(base.watchShows || [], mine.watchShows || [], theirs.watchShows || [], (a, b) => a.id === b.id, true).slice(0, SHOWS_MAX),
      plans: syncList(base.plans || [], mine.plans || [], theirs.plans || [], (a, b) => a.t === b.t && a.s === b.s, true, planBoth).slice(0, 30)
    };
    const mt = {}, tm = (d, k) => Number((d.mt || {})[k]) || 0;
    for (const k of SYNC_ONE) {
      const diff = (d) => syncSig(d[k]) !== syncSig(base[k]) || tm(d, k) > tm(base, k);
      const own = diff(mine) && (!diff(theirs) || tm(mine, k) >= (theirs.mt ? tm(theirs, k) : theirsAt)), win = own ? mine : theirs;
      if (win[k] === void 0) delete out[k];
      else out[k] = win[k];
      const t = Math.max(tm(win, k), own || theirs.mt ? 0 : diff(theirs) ? theirsAt : tm(base, k));
      if (t) mt[k] = t;
    }
    if (Object.keys(mt).length) out.mt = mt;
    else delete out.mt;
    return out;
  }
  function syncSent(base, sent, theirs) {
    const rows = (b, s, t, same) => {
      const B = b || [], S = s || [], T = t || [], find = (l, x) => l.find((y) => same(y, x) && rowAt(y) === rowAt(x));
      return [...T.map((x) => find(S, x) || find(B, x)).filter((x) => x !== void 0), ...B.filter((x) => find(S, x) !== void 0 && find(T, x) === void 0)];
    };
    const id = (a, b) => a === b;
    const out = {
      ...base,
      mt: { ...base.mt || {} },
      favorites: rows(base.favorites, sent.favorites, theirs.favorites, id),
      favIssuers: rows(base.favIssuers, sent.favIssuers, theirs.favIssuers, id),
      favMovies: rows(base.favMovies, sent.favMovies, theirs.favMovies, syncFilm),
      watch: rows(base.watch, sent.watch, theirs.watch, syncFilm),
      favPeople: rows(base.favPeople, sent.favPeople, theirs.favPeople, (a, b) => a.id === b.id),
      favShows: rows(base.favShows, sent.favShows, theirs.favShows, (a, b) => a.id === b.id),
      watchShows: rows(base.watchShows, sent.watchShows, theirs.watchShows, (a, b) => a.id === b.id),
      plans: rows(base.plans, sent.plans, theirs.plans, (a, b) => a.t === b.t && a.s === b.s)
    };
    for (const k of SYNC_ONE) if (syncSig(sent[k]) === syncSig(theirs[k])) {
      out[k] = sent[k];
      if (sent.mt && sent.mt[k]) out.mt[k] = sent.mt[k];
    }
    return out;
  }
  function syncGuess(mine, at) {
    const old = (l) => (l || []).filter((x) => !(rowAt(x) > at));
    return { ...mine, favMovies: old(mine.favMovies), watch: old(mine.watch), favPeople: old(mine.favPeople), favShows: old(mine.favShows), watchShows: old(mine.watchShows) };
  }
  function syncInto(s, d) {
    const had = s.plans || [], next = syncApply(s, d);
    if (next.plans) next.plans = next.plans.map((p) => {
      const o = had.find((x) => x.t === p.t && x.s === p.s);
      if (!o) return p;
      for (const k of Object.keys(o)) if (!(k in p)) delete o[k];
      return Object.assign(o, p);
    });
    Object.assign(s, next);
  }
  var cacheGet = (name) => platform().cacheGet(name);
  var cacheSet = (name, v) => platform().cacheSet(name, v);
  var DATA_BASE = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/";
  var DATA_VER = "data-ver.json";
  var DATA_LIST_MS = 6e4;
  var DATA_LIST_WAIT = 1e3;
  var DATA_SAME_MS = 36e5;
  var DATA_LAG_MS = 10 * 6e4;
  var dataFile = (url) => url.slice(DATA_BASE.length).replace(/\?.*$/, "");
  function dataHeldAll() {
    try {
      const o = JSON.parse(cacheGet(DATA_VER) || "null");
      return o && typeof o === "object" && !Array.isArray(o) ? o : {};
    } catch (_) {
      return {};
    }
  }
  function dataHeld(cache2, at) {
    if (!platform().dataVersion) return null;
    const h = dataHeldAll()[cache2];
    return Array.isArray(h) && h[0] === at && typeof h[1] === "string" && !!h[1] && typeof h[2] === "number" ? h : null;
  }
  var heldVer = (cache2, at) => {
    const h = dataHeld(cache2, at);
    return h ? h[1] : "";
  };
  function keptAt(cache2, at) {
    const h = dataHeld(cache2, at);
    return h && h[2] > at && h[2] <= Date.now() + 6e4 ? h[2] : at;
  }
  function dataNote(cache2, at, v, okAt = at) {
    if (!v || !platform().dataVersion) return;
    try {
      const all = dataHeldAll();
      all[cache2] = [at, v, okAt];
      cacheSet(DATA_VER, JSON.stringify(all));
    } catch (_) {
    }
  }
  var dataListMem = null;
  var dataListGot = null;
  function dataVersions() {
    const now = Date.now();
    if (dataListMem && Math.abs(now - dataListMem.at) < DATA_LIST_MS) return dataListMem.job;
    const net = (async () => {
      const r = await platform().fetchText(DATA_BASE + "versions.json?t=" + Math.floor(now / 6e4), { accept: "application/json" });
      const d = r.status === 200 ? JSON.parse(r.body) : null;
      return d && d.v === 1 && d.f && typeof d.f === "object" && !Array.isArray(d.f) ? { at: now, f: d.f } : null;
    })().catch(() => null);
    const mem = { at: now, job: Promise.race([net, delay(DATA_LIST_WAIT).then(() => null)]) };
    dataListMem = mem;
    void net.then((l) => {
      if (!l) return;
      dataListGot = l;
      if (dataListMem === mem) mem.job = net;
    });
    return mem.job;
  }
  async function dataSame(file, cache2, at, ttl) {
    const h = dataHeld(cache2, at);
    if (!h || netDown()) return false;
    const list = await dataVersions();
    if (!list || typeof list.f[file] !== "string" || list.f[file] !== h[1]) return false;
    const again = dataHeld(cache2, at);
    if (!again || again[1] !== h[1]) return false;
    dataNote(cache2, at, h[1], Math.max(again[2], list.at - Math.max(0, ttl - DATA_SAME_MS)));
    return true;
  }
  function dataKeep(file, cache2, at, v, ttl) {
    const now = Date.now(), l = dataListGot;
    const lag = !!l && Math.abs(now - l.at) < 5 * 6e4 && typeof l.f[file] === "string" && l.f[file] !== v;
    dataNote(cache2, at, v, lag ? Math.max(at, now - ttl + DATA_LAG_MS) : now);
  }
  var netDown = () => !!platform().netDown?.();
  var DOWN_KEEP = 7 * 864e5;
  var usable = (at, ms) => {
    const age = Date.now() - at;
    return age < ms || age < DOWN_KEEP && netDown();
  };
  function unlessDown(p, held) {
    if (!held || !platform().netDown) return p;
    let done = false;
    const fin = p.finally(() => {
      done = true;
    });
    fin.catch(() => void 0);
    const watch = (async () => {
      while (!done) {
        if (netDown()) throw new Error(OFFLINE);
        await delay(250);
      }
      return fin;
    })();
    return Promise.race([fin, watch]);
  }
  var servedAt = {};
  function netNote(when) {
    if (!netDown()) return "";
    const at = when ? Math.min(...[servedAt["tw-near"], servedAt["tw-movies"]].filter((x) => x > 0)) : Infinity;
    if (!Number.isFinite(at)) return OFFLINE;
    const s = new Date(at + 8 * 36e5).toISOString();
    return `${OFFLINE}，這是 ${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))} ${s.slice(11, 16)} 的資料`;
  }
  async function netRetry() {
    try {
      await platform().fetchText(DATA_BASE + "versions.json?t=" + Date.now(), { accept: "application/json" });
    } catch (_) {
      return false;
    }
    if (netDown()) return false;
    expireShowtimes(0);
    metaMem = null;
    upcomingMem = null;
    twIndexMem = null;
    dataListMem = null;
    boxMem = boxYearsMem = boxWeeksMem = null;
    return true;
  }
  function earlyClock(early) {
    let arm = () => {
    };
    const armed = early ? new Promise((ok) => {
      arm = ok;
    }) : Promise.resolve();
    return { arm, after: (ms) => armed.then(() => delay(ms)).then(() => null) };
  }
  var dataTook = {};
  var QUICK_CPMS = 170;
  function netQuick(file) {
    const t = dataTook[file];
    return !!t && Date.now() - t.end < 1e4 && Date.now() >= t.end && t.ms >= 20 && t.len >= QUICK_CPMS * t.ms;
  }
  var MISS_RETRY = 6e4;
  var dataState = {};
  function trackLate(name, first, net, put) {
    const was = dataState[name], st = { ok: false, job: Promise.resolve() };
    dataState[name] = st;
    const got = () => {
      if (dataState[name] === st) st.ok = true;
      lateClear();
    };
    st.job = first.then(async (d) => {
      if (d) {
        if (was && !was.ok) got();
        else st.ok = true;
        return;
      }
      lateAsked = true;
      const n = net(), x = n ? await n : null;
      if (put(x)) got();
    }).catch(() => void 0);
  }
  function lateClear() {
    extraSchedMem = null;
    filmIxMem = null;
    for (const c of [chainDayCache, mergedDayCache, offForMem]) for (const k of Object.keys(c)) delete c[k];
  }
  var lateAsked = false;
  var lateJob = null;
  var lateWaiting = false;
  var lateWake = () => {
  };
  var moviesHad = { meta: true, chain: true, near: true };
  var LATE_OF = { meta: ["meta"], chain: ["showtimes", "official", "at"], near: ["tw-near"] };
  var moviesPart = () => !!moviesCache && !(moviesHad.meta && moviesHad.chain && moviesHad.near);
  var moviesReading = () => moviesPart() && !lateWaiting && !netDown();
  function dataLate() {
    const asked = lateAsked;
    lateAsked = false;
    if (!asked) return null;
    return lateJob ||= lateStep().catch(() => void 0).then(() => {
      lateJob = null;
    });
  }
  async function lateStep() {
    const okAll = (names) => names.every((n) => !dataState[n] || dataState[n].ok);
    for (let tries = 0; ; tries++) {
      const need = Object.keys(LATE_OF).filter((k) => moviesPart() ? !moviesHad[k] : !okAll(LATE_OF[k])).map((k) => LATE_OF[k]);
      if (dataState["cast-now"] && !dataState["cast-now"].ok) need.push(["cast-now"]);
      if (!need.length) return;
      const wait = need.map((names) => Promise.all(names.map((n) => dataState[n]?.job)).then(() => {
        if (!okAll(names)) throw new Error(names[0]);
      }));
      const some = await Promise.any(wait).then(() => true, () => false);
      if (some) {
        await delay(300);
        if (!moviesPart() || await buildMovies(true).then(() => true, () => false)) return;
      }
      lateWaiting = true;
      await Promise.race([delay(tries < 3 ? MISS_RETRY + 500 : 3e5), new Promise((ok) => {
        lateWake = ok;
      })]);
      lateWaiting = false;
      void loadMeta().catch(() => null);
      void chainAll().catch(() => null);
      void loadTwData(false).catch(() => null);
      await delay(50);
    }
  }
  async function dataGet(url, held) {
    const t0 = Date.now();
    const r = await unlessDown(platform().fetchText(url, { accept: "application/json" }), held);
    if (r.status === 200) dataTook[dataFile(url)] = { end: Date.now(), ms: Date.now() - t0, len: r.body.length };
    const ver = platform().dataVersion;
    let v = "";
    if (ver && r.status === 200) {
      try {
        v = String(await ver(r.body) || "");
      } catch (_) {
      }
    }
    return { status: r.status, body: r.body, v };
  }
  var DATA_HOURLY_MS = 75 * 6e4;
  function dropStaleCaches(version) {
    try {
      if (!version || cacheGet("cache-version.txt") === version) return;
      const thisYear = Number(todayTPE().slice(0, 4));
      const names = ["meta2.json", "meta-app.json", "cast-now.json", "ratings-years3.json", "boxoffice-years3.json", "boxoffice5.json", "boxoffice-weeks.json", "upcoming.json", "festival.json", "festival-index.json", "official.json", "showtimes.json", "tw-near.json", "tw-far.json", "tw-movies.json"];
      for (let y = 2016; y <= thisYear; y++) names.push(`intro-${y}.json`, `festival-${y}.json`);
      for (const n of names) if (cacheGet(n)) cacheSet(n, "");
      cacheSet("cache-version.txt", version);
    } catch (_) {
    }
  }
  var jsonMem = {};
  function dataJson(file, ttl, ok, keep = 7 * 864e5) {
    const hit = jsonMem[file];
    if (hit && Date.now() - hit.at < Math.min(ttl, 18e5)) return hit.job;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet(file) || "null");
      } catch (_) {
      }
      if (disk && !ok(disk.d)) disk = null;
      if (disk && Date.now() - keptAt(file, disk.at) < ttl) return disk.d;
      try {
        if (disk && await dataSame(file, file, disk.at, ttl)) return disk.d;
        const r = await dataGet(`${DATA_BASE}${file}?t=${Math.floor(Date.now() / 18e5)}`, disk);
        if (disk && r.status === 200 && r.v && r.v === heldVer(file, disk.at)) {
          dataKeep(file, file, disk.at, r.v, ttl);
          return disk.d;
        }
        const d = r.status === 200 ? JSON.parse(r.body) : null;
        if (d && ok(d)) {
          const now = Date.now();
          cacheSet(file, JSON.stringify({ at: now, d }));
          dataNote(file, now, r.v);
          return d;
        }
      } catch (_) {
      }
      if (jsonMem[file]) jsonMem[file].at = Date.now() - Math.min(ttl, 18e5) + 6e4;
      return disk && Date.now() - disk.at < keep ? disk.d : null;
    })();
    jsonMem[file] = { at: Date.now(), job };
    return job;
  }
  var dataJsonDrop = (file) => {
    delete jsonMem[file];
  };
  var themeMem = {};
  function loadTheme(id, year) {
    const mk = id + year, hit = themeMem[mk];
    if (hit && Date.now() - hit.at < 18e5) return hit.job;
    const file = `theme-${id}.json`, TTL = 6 * 36e5;
    const setOf = (d) => ({ k: new Set(d.k.concat(d.y && d.y[year] || [])), ...Array.isArray(d.t) ? { t: new Set(d.t) } : {}, f: Array.isArray(d.f) ? d.f : [] });
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet(file) || "null");
      } catch (_) {
      }
      if (disk && disk.d && Date.now() - keptAt(file, disk.at) < TTL) return setOf(disk.d);
      try {
        if (disk && disk.d && await dataSame(file, file, disk.at, TTL)) return setOf(disk.d);
        const r = await dataGet(`https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/${file}?t=${Math.floor(Date.now() / 18e5)}`, disk);
        if (disk && disk.d && r.status === 200 && r.v && r.v === heldVer(file, disk.at)) {
          dataKeep(file, file, disk.at, r.v, TTL);
          return setOf(disk.d);
        }
        const d = r.status === 200 ? JSON.parse(r.body) : null;
        if (d && Array.isArray(d.k)) {
          const now = Date.now();
          cacheSet(file, JSON.stringify({ at: now, d }));
          dataNote(file, now, r.v);
          return setOf(d);
        }
      } catch (_) {
      }
      if (!disk) delete themeMem[mk];
      return disk && disk.d ? setOf(disk.d) : null;
    })();
    themeMem[mk] = { at: Date.now(), job };
    return job;
  }
  async function loadThemeExtra(id) {
    const d = await loadServed(`theme-${id}-x`, FESTIVAL_URL.replace(/festival\.json$/, `theme-${id}-x.json`), 24 * 150, (x) => !!x.f).catch(() => null);
    if (!d) return null;
    const day = Math.floor((Date.now() + 8 * 36e5) / 864e5), names = (l) => (l || []).map((n) => STREAM_NAME[n] || n).filter((n, i, a) => a.indexOf(n) === i).join("、");
    return new Map(Object.entries(d.f).filter(([, x]) => day - x.d < 150).map(([t, x]) => [Number(t), {
      poster: x.p && TMDB_PATH.test(x.p) ? "https://image.tmdb.org/t/p/w342" + x.p : "",
      mins: x.m || 0,
      at: day - x.d >= 3 ? "" : names(x.s) || (x.r && x.r.length ? "租借：" + names(x.r) : x.b && x.b.length ? "購買：" + names(x.b) : "沒查到平台")
    }]));
  }
  var themeHas = (set, title) => {
    const k = dataKey(title);
    if (set.t) {
      const f = catalogHit(title);
      return f && f.tmdb ? set.t.has(f.tmdb) : set.k.has(k);
    }
    return set.k.has(k) || set.k.has(communityKey(title)) || set.k.has(k.replace(/〔[^〕]*〕$/, ""));
  };
  async function get(url) {
    const r = await platform().fetchText(url, { "User-Agent": UA, "Accept-Language": "zh-TW,zh;q=0.9" });
    return { ok: r.status >= 200 && r.status < 300, body: r.body, status: r.status };
  }
  async function getText(url) {
    const r = await get(url);
    if (!r.ok) throw new Error("網站暫時讀不到：" + url);
    return r.body;
  }
  async function parseMany(name, htmls) {
    const body = `${PARSERS_JS}
var hs=${JSON.stringify(htmls)};try{return JSON.stringify({ok:true,v:hs.map(function(x){return ${name}(new DOMParser().parseFromString(x,'text/html'));})});}catch(e){return JSON.stringify({ok:false,e:String(e&&e.message||e)});}`;
    const r = JSON.parse(await platform().runInWebView(body));
    if (!r.ok) throw new Error(r.e);
    return r.v;
  }
  var parse = async (name, html) => (await parseMany(name, [html]))[0];
  var CINEMAS_TTL = 6 * 36e5;
  var twIndexMem = null;
  function twIndex() {
    return twIndexMem ||= (async () => {
      const at = Number(cacheGet("cinemas-at.txt") || 0), c = cacheGet("cinemas.json");
      if (c && Date.now() - at < CINEMAS_TTL) {
        try {
          const l = JSON.parse(c);
          if (l.length) return l;
        } catch (_) {
        }
      }
      try {
        const list = await parse("parseTwIndex", await unlessDown(getText(TW + "/cinemas/"), c));
        if (list.length) {
          cacheSet("cinemas.json", JSON.stringify(list));
          cacheSet("cinemas-at.txt", String(Date.now()));
        }
        return list;
      } catch (e) {
        if (!c) {
          twIndexMem = null;
          throw e;
        }
        return JSON.parse(c);
      }
    })();
  }
  async function loadCinemas() {
    const list = await twIndex();
    const tw = list.map((c) => ({ ...c, source: "tw", url: `${TW}/cinemas/${c.id}/` }));
    const own = {};
    EXTRA.forEach((c) => {
      own[c.id] = true;
    });
    const main = tw.filter((c) => !own[c.id]).concat(EXTRA);
    const alias = {};
    const others = (await loadAtTheaters()).filter((c) => {
      const twin = sameCinema(c, main);
      if (twin) alias[c.id] = twin.id;
      return !twin;
    });
    cinemaAlias = alias;
    cacheSet("cinema-alias.json", JSON.stringify(alias));
    return main.concat(others);
  }
  var cinemaAlias = null;
  function cinemaNowId(id) {
    const moved = CINEMA_MOVED[id] || id;
    return cinemaAlias && cinemaAlias[moved] || moved;
  }
  var CHAINS = [
    { name: "威秀", re: /威秀|MUVIE/i, note: "含 MUVIE CINEMAS" },
    { name: "秀泰", re: /秀泰/ },
    { name: "國賓", re: /國賓/ },
    { name: "in89", re: /in89/i },
    { name: "新光", re: /新光影城/ },
    { name: "喜樂時代", re: /喜樂時代/ },
    { name: "百老匯", re: /百老匯/ },
    { name: "美麗新", re: /美麗新/ },
    { name: "光點", re: /光點/ }
  ];
  var INDIE = "獨立影城";
  function chainOf(c) {
    const hit = CHAINS.find((x) => x.re.test(c.name || ""));
    return hit ? hit.name : INDIE;
  }
  var cinemaNameKey = (name) => String(name || "").replace(/臺/g, "台").replace(/影城|電影院|大戲院|戲院|影院|數位|[\s_（）()・·\-－—,，.]/g, "").replace(/[店館]$/, "").toLowerCase();
  function sameCinema(c, list) {
    const k = cinemaNameKey(c.name);
    if (!k) return null;
    const grams = (s) => {
      const g = {};
      for (let i = 0; i < s.length - 1; i++) g[s.slice(i, i + 2)] = true;
      return g;
    };
    const a = grams(k), na = Object.keys(a).length;
    for (const x of list) {
      const xk = cinemaNameKey(x.name);
      if (xk === k) return x;
      if (x.city !== c.city || na < 3) continue;
      const b = grams(xk), nb = Object.keys(b).length;
      const both = Object.keys(a).filter((g) => b[g]).length;
      if (both / Math.max(1, na + nb - both) >= 0.75) return x;
    }
    return null;
  }
  var AT = "https://www.atmovies.com.tw";
  function splitAddress(addr, region) {
    const a = addr.replace(/臺/g, "台");
    const m = a.match(/^(\S{2}[市縣])(\S{1,3}?[區鎮鄉市])/);
    return m ? { city: m[1], district: m[2] } : { city: AT_REGIONS[region] || "其他", district: "" };
  }
  function atCinema(id, region, name, address) {
    const { city, district } = splitAddress(address, region);
    return { id: "at-" + id, name, city, district, source: "at", url: `${AT}/showtime/${id}/${region}/`, address, aliases: "開眼" };
  }
  async function loadAtTheaters() {
    const builtin = AT_BUILTIN.map(([id, region, name, address]) => atCinema(id, region, name, address));
    const known = /* @__PURE__ */ new Set([...AT_COVERED, ...AT_SKIP, ...AT_BUILTIN.map((r) => r[0])]);
    let found = [];
    const cached = cacheGet("at-theaters.json");
    const parsed = cached ? JSON.parse(cached) : null;
    const served = (await loadAtData())?.theaters;
    if (served && served.length) {
      found = served;
    } else if (parsed && Date.now() - parsed.at < 7 * 864e5) {
      found = parsed.list;
    } else {
      try {
        const regions = Object.keys(AT_REGIONS);
        const pages = await Promise.all(regions.map((r) => getText(`${AT}/showtime/${r}/`).catch(() => "<html><body></body></html>")));
        const lists = await parseMany("parseAtRegion", pages);
        found = [].concat(...lists.map((l, i) => l.filter((t) => t.region === regions[i])));
        if (found.length) cacheSet("at-theaters.json", JSON.stringify({ at: Date.now(), list: found }));
      } catch (_) {
        found = parsed ? parsed.list : [];
      }
    }
    const extra2 = found.filter((t) => !known.has(t.id)).map((t) => atCinema(t.id, t.region, t.name, ""));
    return builtin.concat(extra2);
  }
  var AT_DATA_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/at.json";
  var atDataMem = null;
  function loadAtData() {
    if (!metaOn) return Promise.resolve(servedLocal.at || null);
    if (atDataMem && Date.now() - atDataMem.at < 20 * 6e4) return atDataMem.job;
    const fresh = (d) => (splitDays(d), d && d.days && usable(d.updated, 12 * 36e5) ? d : null);
    let net = null;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("at-data.json") || "null");
      } catch (_) {
      }
      if (disk && Date.now() - keptAt("at-data.json", disk.at) < 30 * 6e4 && Date.now() - servedForce > 15e3) return fresh(disk.data);
      const held = disk && disk.data && typeof disk.data.days === "object" ? disk : null;
      net = (async () => {
        const r = await dataGet(AT_DATA_URL + "?t=" + Math.floor(Date.now() / (20 * 6e4)));
        if (r.status !== 200) return null;
        if (held && r.v && r.v === heldVer("at-data.json", held.at)) {
          dataKeep("at.json", "at-data.json", held.at, r.v, 30 * 6e4);
          return held.data;
        }
        const data = JSON.parse(r.body);
        if (!data || typeof data.days !== "object") return null;
        const now = Date.now();
        cacheSet("at-data.json", JSON.stringify({ at: now, data }));
        dataNote("at-data.json", now, r.v);
        return data;
      })().catch(() => null);
      const got = await unlessDown(Promise.race([net, delay(4e3).then(() => null)]), held).catch(() => null);
      return fresh(got || (disk ? disk.data : null));
    })();
    const mem = atDataMem = { at: Date.now(), job };
    trackLate("at", job, () => net, (x) => {
      const d = fresh(x);
      if (atDataMem === mem) {
        if (d) mem.job = Promise.resolve(d);
        else mem.at = Date.now() - 20 * 6e4 + MISS_RETRY;
      }
      return d;
    });
    return job;
  }
  var atDayCache = {};
  async function atDayLive(url, date) {
    const full = date ? `${url}${date.replace(/-/g, "")}/` : url;
    if (!atDayCache[full]) {
      const d = await parse("parseAtDay", await getText(full));
      atDayCache[full] = { ...d, movies: onlyFilms(d.movies) };
    }
    return atDayCache[full];
  }
  async function atDay(c, date) {
    const data = await loadAtData();
    const hit = data?.days[c.id.replace(/^at-/, "")]?.[date || todayTPE()];
    if (hit && hit.date) return hit;
    return atDayLive(c.url, date);
  }
  var TW_NEAR_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/tw-near.json";
  var TW_FAR_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/tw-far.json";
  var TW_MOVIES_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/tw-movies.json";
  var OFFICIAL_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/official.json";
  var SHOWTIMES_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/showtimes.json";
  var officialIdents = {};
  var servedMem = {};
  var servedForce = 0;
  function forceServed() {
    servedForce = Date.now();
  }
  var servedLocal = {};
  function setServedLocal(name, data) {
    servedLocal[name] = data;
  }
  var SERVED_HOURLY = /^(tw-near|tw-movies|official|showtimes|festival-index|festival|intro-now)$/;
  function loadServed(name, url, maxHours, ok, early = false) {
    if (!metaOn) {
      const d = servedLocal[name];
      return Promise.resolve(d && ok(d) ? d : null);
    }
    const hit = servedMem[name];
    if (hit && Date.now() - hit.at < 20 * 6e4) {
      if (!early) hit.arm();
      return hit.job;
    }
    const clock = earlyClock(early);
    const fresh = (d) => {
      if (name === "tw-near" || name === "tw-far") splitDays(d);
      if (!d || !ok(d) || !usable(d.updated, maxHours * 36e5)) return null;
      servedAt[name] = d.updated;
      return d;
    };
    let net = null;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet(name + ".json") || "null");
      } catch (_) {
      }
      const forced = Date.now() - servedForce <= 15e3;
      if (disk && Date.now() - keptAt(name + ".json", disk.at) < 30 * 6e4 && !forced) return fresh(disk.data);
      const held = disk && disk.data && ok(disk.data) ? disk : null;
      if (held && !forced && !(SERVED_HOURLY.test(name) && Date.now() - held.data.updated > DATA_HOURLY_MS) && await dataSame(dataFile(url), name + ".json", held.at, 30 * 6e4).catch(() => false)) return fresh(held.data);
      net = (async () => {
        const r = await dataGet(url + "?t=" + Math.floor(Date.now() / (20 * 6e4)));
        if (r.status !== 200) return null;
        if (held && r.v && r.v === heldVer(name + ".json", held.at)) {
          dataKeep(dataFile(url), name + ".json", held.at, r.v, 30 * 6e4);
          return held.data;
        }
        const data = JSON.parse(r.body);
        if (!data || !ok(data)) return null;
        const now = Date.now();
        cacheSet(name + ".json", JSON.stringify({ at: now, data }));
        dataNote(name + ".json", now, r.v);
        return data;
      })().catch(() => null);
      const got = await unlessDown(Promise.race([net, clock.after(6e3)]), held).catch(() => null);
      return fresh(got || (disk ? disk.data : null));
    })();
    const mem = servedMem[name] = { at: Date.now(), job, arm: clock.arm };
    trackLate(name, job, () => net, (x) => {
      const d = fresh(x);
      if (servedMem[name] === mem) {
        if (d) mem.job = Promise.resolve(d);
        else mem.at = Date.now() - 20 * 6e4 + MISS_RETRY;
      }
      return d;
    });
    return job;
  }
  function servedStale(name) {
    try {
      const d = JSON.parse(cacheGet(name + ".json") || "null");
      return d && d.data ? d.data : null;
    } catch (_) {
      return null;
    }
  }
  function showtimesUpdated() {
    const d = servedStale("tw-near");
    return d && typeof d.updated === "number" ? d.updated : 0;
  }
  var SOURCE_WARN = [
    // 2026-12-07：新光那一行提醒照使用者的意思拿掉了（對照開眼的修正 SK_AT 還留著：新光官網資料超過 26 小時沒更新、退回場次通時才用得到）
  ];
  function cinemaSourceWarn(id, short = false) {
    const w = SOURCE_WARN.find((x) => x.re.test(id));
    return w ? short ? w.short : w.text : "";
  }
  function showtimesStaleNote() {
    if (netDown()) return "";
    const at = showtimesUpdated(), h = at ? Math.floor((Date.now() - at) / 36e5) : 0;
    return h >= 3 ? `場次資料已經 ${h >= 48 ? Math.floor(h / 24) + " 天" : h + " 小時"}沒有更新，影城數和場次可能不是最新的。` : "";
  }
  var loadTwData = (far, early = false) => loadServed(far ? "tw-far" : "tw-near", far ? TW_FAR_URL : TW_NEAR_URL, far ? 24 : 12, (d) => typeof d.days === "object", early);
  var servedShowtimes = (early = false) => loadServed("showtimes", SHOWTIMES_URL, 12, (d) => typeof d.cinemas === "object", early);
  var servedOfficial = (early = false) => loadServed("official", OFFICIAL_URL, 12, (d) => typeof d.cinemas === "object", early);
  var twDayCache = {};
  async function twDayLive(c, date) {
    const key = c.id + "|" + (date || "");
    if (!twDayCache[key]) {
      const url = date ? `${TW}/cinemas/${c.id}/${date}/` : c.url;
      twDayCache[key] = await parse("parseTwDay", await getText(url));
    }
    return twDayCache[key];
  }
  async function twNight(c, d) {
    if (!d.date || !twOwnDay(c.id)) return d;
    const nd = addDays(d.date, 1), next = nd === todayTPE() || nd !== addDays(todayTPE(), 7) && d.dates.indexOf(nd) >= 0 ? (
      /* 第 7 天要另外上網讀，很多間一起查會太慢：官網那份本來就有 */
      await twDay(c, nd).catch(() => null)
    ) : null;
    return { ...d, movies: joinDays(pickLate(d.movies, false), next && next.date === nd ? pickLate(next.movies, true) : []) };
  }
  async function twDay(c, date) {
    const today = todayTPE();
    const day = date || today;
    const key = c.id + "|" + (date || "");
    if (twDayCache[key]) return twDayCache[key];
    const off = Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 864e5);
    if (off >= 0 && off <= 6) {
      const data = await loadTwData(off >= 2);
      const hit = data?.days[c.id]?.[day];
      if (hit && hit.date === day) return twDayCache[key] = await skFix(c.id, { cinema: c.name, ...hit });
    }
    const live = await twDayLive(c, date);
    return SK_AT[c.id] ? twDayCache[key] = await skFix(c.id, live) : live;
  }
  async function twDayOr(c) {
    try {
      return await twDay(c);
    } catch (e) {
      const chain = await chainDays(c).catch(() => null);
      if (!chain || !Object.keys(chain).some((d) => chain[d].length && aliveDay(d, chain[d]))) throw e;
      return { cinema: c.name, address: c.address || "", date: "", dates: [], booking: "", movies: [] };
    }
  }
  var SK_AT = {
    "skcinemas-lionforest": ["t02b05", "a02"],
    "skcinemas-tianmu": ["t02d04", "a02"],
    "skcinemas-taoyuan": ["t03315", "a03"],
    "skcinemas-taichung": ["t04401", "a04"],
    "skcinemas-tainan": ["t06607", "a06"]
  };
  var skKey = (t) => normTitle(baseTitle(t)).replace(/劇場版|\d+週年|數位紀念版|數位修復版|紀念版|重映版?|[(（].*?[)）]/g, "");
  function skFilmsIn(at, id, date) {
    const a = SK_AT[id], d = a && at ? at.days[a[0]]?.[date] : null;
    return d && d.movies && d.movies.length ? d.movies.map((m) => skKey(m.title)) : null;
  }
  var skKeeps = (keys, title) => {
    const k = skKey(title);
    return !k || keys.some((a) => a === k || a.length >= 2 && k.length >= 2 && (a.indexOf(k) >= 0 || k.indexOf(a) >= 0));
  };
  async function skFix(id, d) {
    if (!SK_AT[id] || !d.date) return d;
    const keys = skFilmsIn(await loadAtData().catch(() => null), id, d.date);
    return keys ? { ...d, movies: d.movies.filter((m) => skKeeps(keys, m.title)) } : d;
  }
  async function chainDays(c) {
    if (!/^(showtimes|ambassador|in89|vscinemas|skcinemas|century|broadway|cmpc|miramar)-/.test(c.id)) return null;
    return (await chainAll())?.[c.id]?.schedules || null;
  }
  var OFFICIAL_FIRST = /^(in89|showtimes|skcinemas)-/;
  var CHAIN_SLUG = "st:";
  var isChainSlug = (slug) => String(slug || "").indexOf(CHAIN_SLUG) === 0;
  var plainTitle = (t) => baseTitle(String(t || "")).normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  var NOT_A_FILM = /^(休館|公休|暫停營業|停業|包場|場地租借|設備維修|維修中?)$/;
  var onlyFilms = (list) => list && list.some((m) => NOT_A_FILM.test(m.title.trim())) ? list.filter((m) => !NOT_A_FILM.test(m.title.trim())) : list;
  var dayNo = (t) => (String(t || "").normalize("NFKC").match(/^\s*D(?:AY)?\s*(\d{1,2})\s*[-－–—:：_ ]/i) || ["", ""])[1];
  function chainOnlyMovies(chain, known, today) {
    const found = {};
    for (const id of Object.keys(chain)) {
      const sch = chain[id].schedules || {};
      for (const d of Object.keys(sch)) {
        if (!aliveDay(d, sch[d])) continue;
        for (const m of sch[d]) {
          if (d < today && !aliveDay(d, [m])) continue;
          if (known[normTitle(m.title)] || known[looseTitle(m.title)] || known[plainTitle(m.title)] || NOT_A_FILM.test(m.title.trim())) continue;
          const k = dayNo(m.title) + "|" + (plainTitle(m.title) || normTitle(m.title));
          const f = found[k] ||= { m, first: d, cinemas: {}, titles: /* @__PURE__ */ new Set() };
          f.titles.add(m.title);
          if (d < f.first) f.first = d;
          f.cinemas[id] = true;
        }
      }
    }
    return Object.keys(found).map((k) => {
      const f = found[k];
      return { slug: CHAIN_SLUG + f.m.title, title: f.m.title, en: "", rating: f.m.rating || "", runtime: f.m.runtime || 0, cinemaCount: Object.keys(f.cinemas).length, comingSoon: f.first > today, onlyAt: Object.keys(f.cinemas), next: f.first, ...f.titles.size > 1 ? { alts: [...f.titles].filter((t) => t !== f.m.title) } : {}, ...f.m.release ? { release: f.m.release } : {} };
    });
  }
  var chainMem = null;
  var chainFull = /* @__PURE__ */ new WeakSet();
  var extraFull = /* @__PURE__ */ new WeakSet();
  async function chainAll() {
    const [data, extra2] = await Promise.all([
      servedShowtimes().catch(() => null),
      extraSchedules().catch(() => ({}))
    ]);
    if (!data?.cinemas) return Object.keys(extra2).length ? extra2 : null;
    const at = Object.keys(SK_AT).some((id) => !data.cinemas[id] && !extra2[id]) ? await loadAtData().catch(() => null) : null;
    if (chainMem && chainMem.data === data && chainMem.extra === extra2 && chainMem.at === at) return chainMem.out;
    const offs = {};
    for (const id of Object.keys(data.cinemas)) offs[id] = id.indexOf("at-") === 0 ? data.cinemas[id] : { ...data.cinemas[id], schedules: lateHome(data.cinemas[id].schedules || {}) };
    const all = { ...offs, ...extra2 };
    for (const id of Object.keys(data.cinemas)) {
      if (id.indexOf("at-") !== 0 || !extra2[id]) continue;
      const [off, at2] = twinTitles(data.cinemas[id].schedules || {}, extra2[id].schedules || {});
      const schedules = {};
      for (const d of Array.from(/* @__PURE__ */ new Set([...Object.keys(off), ...Object.keys(at2)]))) schedules[d] = off[d] && off[d].length ? mergeChain(at2[d] || [], off[d]) : at2[d] || [];
      all[id] = { ...extra2[id], schedules };
    }
    for (const [id, [code]] of Object.entries(SK_AT)) {
      if (all[id] || !at) continue;
      const schedules = {};
      for (const [d, day] of Object.entries(at.days[code] || {})) if (day && day.movies && day.movies.length) schedules[d] = day.movies;
      if (Object.keys(schedules).length) all[id] = { schedules, notice: "" };
    }
    for (const [id, sp] of Object.entries(data.spare || {})) {
      const schedules = { ...(all[id] || {}).schedules || {} };
      let used = false;
      for (const d of Object.keys(sp.schedules || {})) if (!dayTimes(schedules[d])) {
        schedules[d] = mergeChain(schedules[d] || [], sp.schedules[d]);
        used = true;
      }
      if (used) all[id] = { ...all[id] || {}, schedules, notice: sp.notice || "" };
    }
    for (const id of Object.keys(all)) {
      const sch = all[id].schedules || {};
      let changed = false;
      const schedules = {};
      for (const d of Object.keys(sch)) {
        schedules[d] = foldFormatTitles(splitMono(sch[d]));
        if (schedules[d] !== sch[d]) changed = true;
      }
      if (changed) all[id] = { ...all[id], schedules };
    }
    if (extraFull.has(extra2)) chainFull.add(all);
    chainMem = { data, extra: extra2, at, out: all };
    return all;
  }
  function twinTitles(off, at) {
    const key = (m) => normTitle(String(m.title || "").normalize("NFKC"));
    const times = (m) => Array.from(new Set((m.versions || []).flatMap((v) => v.times))).sort().join(",");
    const to = [{}, {}];
    for (const d of Object.keys(off)) {
      const a = off[d] || [], b = at[d] || [], has = (l, m) => l.some((x) => key(x) === key(m) || plainTitle(x.title) === plainTitle(m.title));
      const fits = (x, y) => {
        const p = key(x), q = key(y), [s, l] = p.length < q.length ? [p, q] : [q, p];
        return Array.from(s).length >= 4 && l.indexOf(s) >= 0 && !!times(x) && times(x) === times(y) && (!x.runtime || !y.runtime || Math.abs(x.runtime - y.runtime) <= 5);
      };
      const left = (l, other) => l.filter((m) => !has(other, m) && !isMono(m.title) && !comboLike(m.title));
      const la = left(a, b), lb = left(b, a);
      for (const x of la) {
        const ys = lb.filter((y2) => fits(x, y2));
        if (ys.length !== 1 || la.filter((o) => fits(o, ys[0])).length !== 1) continue;
        const y = ys[0];
        if (key(x).length < key(y).length) to[0][x.title] = y.title;
        else to[1][y.title] = x.title;
      }
    }
    const put = (sch, map) => Object.keys(map).length ? Object.fromEntries(Object.keys(sch).map((d) => [d, sch[d].map((m) => map[m.title] && !sch[d].some((x) => x.title === map[m.title]) ? { ...m, title: map[m.title] } : m)])) : sch;
    return [put(off, to[0]), put(at, to[1])];
  }
  function foldFormatTitles(list) {
    const plain = {};
    list.forEach((m, i) => {
      if (normTitle(hallTitle(m.title)) === normTitle(m.title) && plain[normTitle(m.title)] === void 0) plain[normTitle(m.title)] = i;
    });
    const into = list.map((m) => {
      const t = normTitle(hallTitle(m.title));
      return t === normTitle(m.title) ? -1 : plain[t] ?? -1;
    });
    if (!into.some((i) => i >= 0)) return list;
    const out = list.map((m, i) => into.indexOf(i) >= 0 ? { ...m, versions: m.versions.slice() } : m);
    list.forEach((m, i) => {
      if (into[i] < 0) return;
      const tgt = out[into[i]];
      for (const v of formatLabels(m.title, m.versions || [])) {
        const same = tgt.versions.findIndex((x) => x.label === v.label);
        if (same < 0) tgt.versions.push(v);
        else tgt.versions[same] = { ...tgt.versions[same], times: Array.from(/* @__PURE__ */ new Set([...tgt.versions[same].times, ...v.times])).sort() };
      }
      if (!tgt.runtime && m.runtime) tgt.runtime = m.runtime;
    });
    return out.filter((_, i) => into[i] < 0);
  }
  function splitMono(list) {
    if (!list || !list.some((m) => isMono(m.title) ? !/黑白版$/.test(m.title) : (m.versions || []).some((v) => isMono(v.label)))) return list;
    const out = [];
    const add = (m) => {
      const same = out.find((x) => normTitle(x.title) === normTitle(m.title));
      if (!same) {
        out.push(m);
        return;
      }
      for (const v of m.versions) {
        const o = same.versions.find((x) => x.label === v.label);
        if (o) o.times = Array.from(/* @__PURE__ */ new Set([...o.times, ...v.times])).sort();
        else same.versions.push(v);
      }
    };
    const copy = (v) => ({ ...v, times: v.times.slice() });
    const plain = (l) => String(l || "").replace(/\s*[（(\[【]\s*黑白版\s*[）)\]】]\s*|黑白版/g, " ").replace(/^[\s・·‧\-/／]+|[\s・·‧\-/／]+$/g, "").replace(/\s+/g, " ") || "一般場";
    for (const m of list) {
      const vs = m.versions || [];
      if (isMono(m.title)) {
        add({ ...m, title: /黑白版$/.test(m.title) ? m.title : `${monoCut(m.title) || m.title} 黑白版`, versions: vs.map((v) => ({ ...copy(v), label: isMono(v.label) ? plain(v.label) : v.label })) });
        continue;
      }
      const mono = vs.filter((v) => isMono(v.label)), rest = vs.filter((v) => !isMono(v.label));
      if (rest.length || !mono.length) add({ ...m, versions: rest.map(copy) });
      if (mono.length) add({ ...m, title: `${m.title} 黑白版`, versions: mono.map((v) => ({ ...copy(v), label: plain(v.label) })) });
    }
    return out;
  }
  var splitDays = (d) => {
    if (d && d.days) for (const c of Object.keys(d.days)) for (const k of Object.keys(d.days[c])) {
      const x = d.days[c][k];
      if (x && x.movies) x.movies = splitMono(onlyFilms(x.movies));
    }
  };
  async function atChainDays(c) {
    const data = await servedShowtimes().catch(() => null);
    if (!data?.cinemas?.[c.id]) return null;
    return (await chainAll())?.[c.id]?.schedules || null;
  }
  var extraSchedMem = null;
  function extraSchedules() {
    if (extraSchedMem && Date.now() - extraSchedMem.at < 20 * 6e4) return extraSchedMem.job;
    const job = (async () => {
      const out = {};
      const [off, at, cinemas] = await Promise.all([
        servedOfficial().catch(() => null),
        loadAtData().catch(() => null),
        loadCinemas().catch(() => [])
      ]);
      if (off) {
        for (const rec of Object.values(off.ident || {})) if (rec && rec.t && (rec.id || rec.p || rec.g || rec.o)) officialIdents[communityKey(rec.t)] = rec;
        for (const id of Object.keys(off.cinemas)) {
          const schedules = {};
          for (const d of Object.keys(off.cinemas[id].schedules || {})) {
            const list = [];
            for (const m of off.cinemas[id].schedules[d]) {
              const rec = off.ident && off.ident[`${m.title}|${m.runtime || 0}`];
              const title = rec && rec.t ? rec.t : m.title;
              const versions = m.versions.map((v) => ({ ...v, label: rec && rec.d ? `${rec.d}・${v.label}` : v.label, times: v.times.slice() }));
              const same = list.find((x) => normTitle(x.title) === normTitle(title));
              if (same) for (const v of versions) addVersion(same.versions, v);
              else list.push({ ...m, title, ...rec && rec.rel ? { release: rec.rel } : {}, versions });
            }
            schedules[d] = list;
          }
          for (const d of Object.keys(schedules)) schedules[d] = splitMono(schedules[d]);
          out[id] = { schedules, notice: off.cinemas[id].notice || "" };
        }
      }
      if (at && at.days) {
        const atOnly = {};
        for (const c of cinemas) if (c.source === "at") atOnly[c.id] = 1;
        for (const id of Object.keys(at.days)) {
          if (!atOnly["at-" + id]) continue;
          const schedules = {};
          const fix = (t) => t.replace(/(^|\s)\?(?=[\u3400-\u9fff])/g, "$1－").replace(new RegExp("(?<=[\\u3400-\\u9fff])\\?(?=\\s\\S)", "g"), "－");
          for (const d of Object.keys(at.days[id])) if (at.days[id][d] && at.days[id][d].movies) schedules[d] = at.days[id][d].movies.map((m) => m.title.indexOf("?") >= 0 ? { ...m, title: fix(m.title) } : m);
          if (Object.keys(schedules).length) out["at-" + id] = { schedules, notice: "" };
        }
      }
      if (off && at) extraFull.add(out);
      return out;
    })();
    extraSchedMem = { at: Date.now(), job };
    return job;
  }
  var HALL_RE = /^((?:第 ?\d+ ?廳|[A-Za-z0-9]+ ?(?:巨幕廳|大廳|廳)|[A-Za-z0-9]+-[Hh]all(?=$|[\s｜|])|[^\s‧·・•｜|]{1,6}廳(?=[\s｜|]))(?: ?[B0-9]{1,2} ?樓(?=[\s｜|]))?)/;
  function versionKey(label) {
    return labelWords(String(label || "")).normalize("NFKC").replace(HALL_RE, "").replace(/^[｜|\s]+/, "").replace(/[·‧・•．.\s｜|/／\-]/g, "").toLowerCase();
  }
  function addVersion(list, v) {
    const exact = list.find((x) => x.label === v.label);
    if (exact) {
      exact.times = Array.from(/* @__PURE__ */ new Set([...exact.times, ...v.times])).sort();
      return;
    }
    const k = versionKey(v.label), hv = hallOf(v.label);
    const cands = list.filter((x) => versionKey(x.label) === k && (!hv || !hallOf(x.label)));
    if (!cands.length) {
      list.push({ ...v, times: v.times.slice() });
      return;
    }
    const known = new Set(cands.flatMap((x) => x.times));
    const fresh = v.times.filter((t) => !known.has(t));
    const into = cands.find((x) => x.times.some((t) => v.times.indexOf(t) >= 0)) || cands[0];
    if (!hallOf(into.label) && hv) into.label = v.label;
    if (fresh.length) into.times = Array.from(/* @__PURE__ */ new Set([...into.times, ...fresh])).sort();
  }
  function dropEventDup(versions) {
    const out = versions.map((v) => ({ ...v, times: v.times.slice() }));
    for (const b of out) for (const a of out) {
      if (a === b || a.label === b.label || b.label.length <= a.label.length || !b.label.endsWith(a.label)) continue;
      a.times = a.times.filter((t) => b.times.indexOf(t) < 0);
    }
    return out.filter((v) => v.times.length);
  }
  function mergeOfficial(tw, off) {
    const out = dropEventDup(off);
    if (!out.length) return tw.map((v) => ({ ...v, times: v.times.slice() }));
    const known = new Set(out.flatMap((x) => x.times));
    for (const v of tw) {
      const k = versionKey(v.label);
      let same = out.filter((x) => versionKey(x.label) === k);
      if (!same.length && k) {
        const pre = out.filter((x) => versionKey(x.label).indexOf(k) === 0);
        if (pre.length === 1) same = pre;
      }
      const fresh = v.times.filter((t) => !known.has(t));
      const into = same.find((x) => x.times.some((t) => v.times.indexOf(t) >= 0)) || same[0];
      if (into) {
        if (hallOf(v.label) && !hallOf(into.label) && same.length === 1 && v.times.every((t) => into.times.indexOf(t) >= 0 || !known.has(t))) into.label = v.label;
        if (fresh.length) into.times = Array.from(/* @__PURE__ */ new Set([...into.times, ...fresh])).sort();
      } else if (fresh.length) out.push({ ...v, times: fresh });
      for (const t of fresh) known.add(t);
    }
    return out;
  }
  var eventless = (t) => normTitle(stripEventWords(t).normalize("NFKC"));
  var sameTimes = (a, b) => {
    const of = (l) => Array.from(new Set(l.flatMap((v) => v.times))).sort().join(",");
    return !!of(a) && of(a) === of(b);
  };
  function mergeChain(movies, extra2) {
    const has = (t) => extra2.some((x) => normTitle(x.title) === normTitle(t));
    if (movies.some((m) => !has(m.title) && has(hallTitle(m.title)))) {
      const list = [];
      for (const m of movies) {
        const go = !has(m.title) && has(hallTitle(m.title)), x = go ? { ...m, title: hallTitle(m.title), versions: formatLabels(m.title, m.versions) } : m;
        const at = list.findIndex((y) => normTitle(y.title) === normTitle(x.title));
        if (at < 0) list.push(x);
        else list[at] = { ...list[at], versions: [...list[at].versions, ...x.versions] };
      }
      movies = list;
    }
    const out = movies.map((m) => ({ ...m, versions: m.versions.map((v) => ({ ...v, times: v.times.slice() })) }));
    for (let em of extra2) {
      let m = out.find((x) => normTitle(x.title) === normTitle(em.title));
      const twin = m ? void 0 : out.find((x) => !extra2.some((e) => normTitle(e.title) === normTitle(x.title)) && eventless(x.title) === eventless(em.title) && sameTimes(x.versions, em.versions));
      if (twin) {
        m = twin;
        m.versions = eventLabels(m.title, m.versions);
        em = { ...em, versions: eventLabels(em.title, em.versions) };
        m.title = stripEventWords(m.title);
      }
      if (!m) {
        out.push({ ...em, versions: dropEventDup(em.versions) });
        continue;
      }
      if (!m.runtime && em.runtime) m.runtime = em.runtime;
      if (em.rating) m.rating = em.rating;
      m.versions = mergeOfficial(m.versions, em.versions);
    }
    return out;
  }
  var multiCache = {};
  async function multiDayLive(c) {
    if (c.source === "eslite") return esliteCinema(c).catch(() => multiFromAt(ESLITE_AT, "誠品電影院", 5, "誠品官網暫時讀不到"));
    if (c.source === "spot-hs") return parse("parseSpotHs", await getText(c.url));
    if (c.source === "lux") return luxCinema().catch(() => luxFromAt());
    if (c.source === "nwac") return nwacCinema();
    if (c.source === "fz15") return fz15Cinema();
    if (c.source === "broadway") return broadwayCinema("Taipei");
    if (c.source === "tfai") throw new Error("國家影視聽中心的官網只接受台灣的連線（由伺服器的資料提供）");
    return spotTaipei();
  }
  var multiJobs = {};
  function multiDay(c) {
    if (multiCache[c.id]) return Promise.resolve(multiCache[c.id]);
    const going = multiJobs[c.id];
    if (going) return going;
    const job = multiJobs[c.id] = multiDayRead(c), done = () => {
      if (multiJobs[c.id] === job) delete multiJobs[c.id];
    };
    job.then(done, () => {
      void delay(1e4).then(done);
    });
    return job;
  }
  async function spotServed(has) {
    for (let i = 0; i < 12; i++) {
      const d = servedStale("official"), h = d && d.cinemas ? d.cinemas["spot-taipei"] : null;
      if (d && h && has(h)) return { day: h, ident: d.ident };
      await delay(500);
    }
    delete servedMem.official;
    throw new Error("光點台北的場次暫時讀不到");
  }
  async function multiDayRead(c) {
    const data = await servedOfficial();
    const hit = data?.cinemas[c.id];
    const today = todayTPE();
    const has = (h) => !!(h && h.schedules && Object.keys(h.schedules).some((d) => d >= today));
    if (!has(hit) && metaOn && c.source === "spot-taipei") {
      if (hit) return multiCache[c.id] = hit;
      const s = await spotServed(has);
      return multiCache[c.id] = await officialTitles(s.day, s.ident).catch(() => s.day);
    }
    const old = has(hit) ? null : servedStale("official");
    const oldHit = old && has(old.cinemas[c.id]) ? old.cinemas[c.id] : null;
    const live = has(hit) ? null : oldHit ? await Promise.race([multiDayLive(c).catch(() => null), delay(2500).then(() => null)]) : await multiDayLive(c);
    const raw = has(hit) ? hit : oldHit && !has(live) ? oldHit : live;
    const r = await officialTitles(raw, data?.ident || (old ? old.ident : void 0)).catch(() => raw);
    multiCache[c.id] = r;
    return r;
  }
  async function nwacCinema() {
    const base = "https://www.nwac.org.tw/tw/";
    const today = todayTPE();
    const events = (await parse("parseNwac", await getText(base + "movie-showings"))).filter((e) => e.date >= today);
    const ids = Array.from(new Set(events.map((e) => e.id).filter(Boolean))).slice(0, 60);
    const details = await parseMany(
      "parseNwacFilm",
      await Promise.all(ids.map((id) => getText(`${base}movies-content/${id}`).catch(() => "<html><body></body></html>")))
    );
    const schedules = {};
    for (const e of events) {
      const d = details[ids.indexOf(e.id)] || { runtime: 0, rating: "" };
      const list = schedules[e.date] || (schedules[e.date] = []);
      let m = list.find((x) => x.title === e.title);
      if (!m) list.push(m = { title: e.title, runtime: d.runtime, rating: d.rating, versions: [] });
      const label = e.hall || "一般場";
      let v = m.versions.find((x) => x.label === label);
      if (!v) m.versions.push(v = { label, times: [] });
      if (v.times.indexOf(e.time) < 0) v.times.push(e.time);
    }
    for (const list of Object.values(schedules)) for (const m of list) for (const v of m.versions) v.times.sort();
    return { schedules, notice: "週一休館。影展、特別放映的售票方式請看官網。" };
  }
  var FZ15_KIND = { sell: "售票", apply: "報名", request: "索票" };
  async function fz15Cinema() {
    const today = todayTPE();
    const rows = await parse("parseFz15", await getText(`${FZ15_URL}&bdate=${today}&edate=${addDays(today, 45)}`));
    const y0 = Number(today.slice(0, 4));
    const dateOf = (md) => {
      const d = `${y0}-${md}`;
      return d < addDays(today, -60) ? `${y0 + 1}-${md}` : d;
    };
    const unitOf = (t) => {
      const m = t.match(/^【\s*([^】]+?)\s*】\s*(.*)$/);
      return m ? { unit: m[1], rest: m[2].trim() } : { unit: "", rest: t };
    };
    const groups = {};
    for (const r of rows) {
      const date = dateOf(r.md);
      if (date < today) continue;
      const u = unitOf(r.title);
      (groups[`${date}|${r.time}|${u.unit || "\0" + r.title}`] ||= []).push({ ...r, date, unit: u.unit, rest: u.rest });
    }
    const schedules = {};
    for (const g of Object.values(groups)) {
      const r = g[0];
      const pack = g.length > 1 && !!r.unit;
      const series = r.unit.split(/[：:]/)[0].trim();
      const title = pack ? r.unit.split(/[：:]/).slice(1).join("：").trim() || r.unit : r.rest || r.title;
      const runtime = pack ? g.reduce((a, x) => a + (x.runtime || 0), 0) : r.runtime;
      const label = [series, pack ? `${g.length} 部短片` : "", FZ15_KIND[r.kind] || r.kind].filter(Boolean).join("・") || "一般場";
      const list = schedules[r.date] || (schedules[r.date] = []);
      let m = list.find((x) => x.title === title);
      if (!m) list.push(m = { title, runtime, rating: r.rating, versions: [] });
      let v = m.versions.find((x) => x.label === label);
      if (!v) m.versions.push(v = { label, times: [] });
      if (v.times.indexOf(r.time) < 0) v.times.push(r.time);
    }
    for (const list of Object.values(schedules)) for (const m of list) for (const v of m.versions) v.times.sort();
    return { schedules, notice: "標「報名」「索票」的場次不用買票，報名、索票的方式請看官網的票務資訊。" };
  }
  var BROADWAY = "https://www.broadway-cineplex.com.tw/Movie/";
  var BROADWAY_RATING = { yn: "普遍級", yp: "保護級", y12: "輔12級", y15: "輔15級", R: "限制級" };
  async function broadwayCinema(theater) {
    const get2 = async (path) => {
      const j = JSON.parse(await getText(BROADWAY + path));
      return j && j.status ? j.Data : null;
    };
    const today = todayTPE(), last = addDays(today, 7);
    const films = (await get2(`GetMovieNow/${theater}`) || []).filter((f) => f.item_value).slice(0, 40);
    if (!films.length) throw new Error("百老匯官網沒有片單");
    const schedules = {};
    await Promise.all(films.map(async (f) => {
      const info = await get2(`GetMovieInfo/${f.item_value}`).catch(() => null);
      const runtime = Number(info && info.ShowTimes) || 0;
      const rating = BROADWAY_RATING[String(info && info.filmlevel || "").trim().split(/\s+/).pop() || ""] || "";
      const dates = (await get2(`GetMovieDate/${theater}/${f.item_value}`).catch(() => null) || []).map((d) => d.item_value).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d) && d >= today && d <= last);
      for (const d of dates) {
        const rows = await get2(`GetMovieTime/${theater}/${f.item_value}/${d}`).catch(() => null) || [];
        for (const r of rows) {
          const t = String(r.ShowTime || "").trim();
          if (!/^\d\d:\d\d$/.test(t)) continue;
          const label = ((String(r.showname || "").match(/\(([^()]+)\)\s*$/) || [])[1] || "").split("/").map((x) => x.trim()).filter(Boolean).map((x) => x === "2D" ? "數位" : { 英文: "英語", 中文: "華語", 國語: "華語" }[x] || x).join(" ") || "一般場";
          const list = schedules[d] || (schedules[d] = []);
          let m = list.find((x) => x.title === f.item_name.trim());
          if (!m) list.push(m = { title: f.item_name.trim(), runtime, rating, versions: [] });
          let v = m.versions.find((x) => x.label === label);
          if (!v) m.versions.push(v = { label, times: [] });
          if (v.times.indexOf(t) < 0) v.times.push(t);
        }
      }
    }));
    for (const list of Object.values(schedules)) for (const m of list) for (const v of m.versions) v.times.sort();
    return { schedules, notice: "" };
  }
  var LUX_HALL = { XL: "XL 巨幕廳（800 席）", L: "L 大廳（218 席）" };
  var LUX_AT = ["t02b03", "a02"];
  var ESLITE_AT = ["t02a08", "a02"];
  var TW_AT = { "miramar-dazhi": ["t02d05", "a02"] };
  async function multiFromAt(at, name, n, why) {
    const c = atCinema(at[0], at[1], name, "");
    const today = todayTPE();
    const schedules = {};
    const days = await Promise.all(Array.from({ length: n }, (_, i) => atDay(c, i ? addDays(today, i) : void 0).catch(() => null)));
    for (const d of days) if (d && d.date && d.date >= today && d.movies.length) schedules[d.date] = d.movies;
    if (!Object.keys(schedules).length) throw new Error(`${name}的場次暫時讀不到（${why}，開眼也沒有資料）`);
    return { schedules, notice: `場次來自開眼電影網（${why}）` };
  }
  var luxFromAt = () => multiFromAt(LUX_AT, "樂聲影城", 3, "樂聲官網只接受台灣的連線");
  async function esliteCinema(c) {
    const r = await parse("parseEslite", await getText(c.url));
    const today = todayTPE();
    if (!Object.keys(r.schedules).some((d) => d >= today)) throw new Error("誠品官網沒有今天以後的場次");
    return r;
  }
  async function luxCinema() {
    const base = "https://www.luxcinema.com.tw/web/";
    const page = await getText(base + "2020.php?type=ShowTimes");
    if (/僅限台灣地區/.test(page)) throw new Error("樂聲官網只接受台灣的連線，請關閉 VPN 後再試");
    const films = await parse("parseLux", page);
    const details = await parseMany(
      "parseLuxFilm",
      await Promise.all(films.map((f) => getText(`${base}2020-movie_item.php?film_id=${f.id}`).catch(() => "<html><body></body></html>")))
    );
    const today = todayTPE();
    const y0 = Number(today.slice(0, 4));
    const schedules = {};
    films.forEach((f, idx) => {
      for (const e of f.entries) {
        const mmdd = `${String(e.month).padStart(2, "0")}-${String(e.day).padStart(2, "0")}`;
        const day = [y0 - 1, y0, y0 + 1].map((y) => `${y}-${mmdd}`).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0];
        const list = schedules[day] || (schedules[day] = []);
        let m = list.find((x) => x.title === f.title);
        if (!m) list.push(m = { title: f.title, runtime: details[idx]?.runtime || 0, rating: details[idx]?.rating || "", versions: [] });
        for (const t of e.times) {
          const label = LUX_HALL[t.hall] || (t.hall ? `${t.hall} 廳` : "其他影廳");
          let v = m.versions.find((x) => x.label === label);
          if (!v) m.versions.push(v = { label, times: [] });
          if (v.times.indexOf(t.t) < 0) v.times.push(t.t);
        }
      }
    });
    for (const list of Object.values(schedules))
      for (const m of list) {
        for (const v of m.versions) v.times.sort(byShowtime);
        const rank = (l) => Object.values(LUX_HALL).indexOf(l) + 1 || 99;
        m.versions.sort((a, b) => rank(a.label) - rank(b.label));
      }
    return { schedules, notice: "樂聲官網沒有標影廳的場次會列在「其他影廳」。" };
  }
  function hallOf(label) {
    const m = String(label || "").match(HALL_RE);
    return m ? m[1] : "";
  }
  var byShowtime = (a, b) => ((isLate(a) ? "2" : "1") + a).localeCompare((isLate(b) ? "2" : "1") + b);
  async function spotTaipei() {
    const today = todayTPE();
    const urls = [];
    for (let k = -3; k <= 1; k++) {
      const d = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + k, 1));
      const ym = d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, "0");
      for (let m = 1; m <= 15; m++) urls.push(`https://www.spot.org.tw/movies/${ym}/m${m}/movies${ym}_m${m}.html`);
    }
    const pages = await Promise.all(urls.map((u) => get(u).catch(() => ({ ok: false, body: "" }))));
    const htmls = pages.filter((p) => p.ok && /movie_title/.test(p.body)).map((p) => p.body);
    const films = (await parseMany("parseSpotMovie", htmls)).filter(Boolean);
    const schedules = {};
    const y0 = Number(today.slice(0, 4));
    for (const f of films) {
      for (const e of f.entries) {
        const mmdd = `${String(e.month).padStart(2, "0")}-${String(e.day).padStart(2, "0")}`;
        const day = [y0 - 1, y0, y0 + 1].map((y) => `${y}-${mmdd}`).sort((a, b) => Math.abs(Date.parse(a) - Date.parse(today)) - Math.abs(Date.parse(b) - Date.parse(today)))[0];
        const list = schedules[day] || (schedules[day] = []);
        let m = list.find((x) => x.title === f.title);
        if (!m) list.push(m = { title: f.title, runtime: f.runtime, versions: [{ label: "官方場次", times: [] }] });
        for (const t of e.times) if (m.versions[0].times.indexOf(t) < 0) m.versions[0].times.push(t);
        m.versions[0].times.sort();
      }
    }
    return { schedules, notice: "" };
  }
  var AT_OWN_SITE = {};
  async function datesOf(c) {
    const today = todayTPE(), yest = lastNight();
    const mark = (dates2, of) => ({
      late: dates2.filter((d) => {
        const l = of(d) || [];
        return d === yest || !!lateTimes(l).length && !dayTimes(l);
      }),
      nights: dates2.filter((d) => lateTimes(of(d) || []).length > 0)
    });
    if (c.source === "at") {
      const [days, chain] = await Promise.all([Promise.all([atDay(c), atDay(c, addDays(today, 1)).catch(() => null), yest ? atDay(c, yest).catch(() => null) : null]), atChainDays(c).catch(() => null)]);
      const dates2 = days.filter((d) => !!d && !!d.date && d.movies.length > 0 && aliveDay(d.date, d.movies)).map((d) => d.date);
      for (const d of Object.keys(chain || {})) if (chain[d].length && aliveDay(d, chain[d])) dates2.push(d);
      const addr = days[0]?.address || c.address || "";
      const own = AT_OWN_SITE[c.id], list = Array.from(new Set(dates2)).sort();
      return {
        ...mark(list, (d) => ((chain || {})[d] || []).concat((days.find((x) => x && x.date === d) || { movies: [] }).movies)),
        dates: list,
        address: addr,
        site: days[0]?.site || (own ? own.site : ""),
        notice: chain ? "" : own && !dates2.length ? own.notice : "這間的場次來自開眼電影網，通常只公布今天（晚上才會有明天）。其他日期請點下方「影城官網」查詢。"
      };
    }
    if (c.source === "tw") {
      const sup = AT_SUPPLEMENT.find((x) => x[0].test(c.name));
      if (sup) atDay(atCinema(sup[1], sup[2], c.name, "")).catch(() => null);
      const [d, chain, spare] = await Promise.all([twDayOr(c), chainDays(c), chainAll().then((a) => a && a[c.id] && a[c.id].notice || "", () => "")]);
      const future = d.dates.filter((x) => x >= today);
      const more = Object.keys(chain || {}).filter((x) => future.indexOf(x) < 0 && aliveDay(x, (chain || {})[x]));
      const dates2 = future.length || more.length ? future.concat(more).sort() : d.dates, only = mark(dates2, (x) => (chain || {})[x]);
      return { late: only.late.filter((x) => x === yest || more.indexOf(x) >= 0), nights: only.nights, dates: dates2, address: d.address, notice: spare, site: d.booking || "" };
    }
    const m = await multiDay(c);
    const dates = Object.keys(m.schedules).filter((x) => aliveDay(x, m.schedules[x])).sort();
    return { ...mark(dates, (d) => m.schedules[d]), dates, address: c.address || "", notice: m.notice, site: c.url };
  }
  var AT_SUPPLEMENT = [
    [/MUVIE CINEMAS\s*台北松仁/, "t02a11", "a02"],
    [/新竹大遠百威秀/, "t03505", "a35"],
    [/MUVIE CINEMAS\s*台中TIGER CITY/i, "t04402", "a04"],
    [/台南南紡威秀/, "t06610", "a06"],
    [/高雄大遠百威秀/, "t07703", "a07"]
  ];
  var SPECIAL_HALL = /gold\s*class|mucrown|titan/i;
  var hallKey = (label) => ((label.match(SPECIAL_HALL) || [""])[0] || "").toLowerCase().replace(/\s/g, "");
  async function supplementHalls(c, date, movies) {
    const s = AT_SUPPLEMENT.find((x) => x[0].test(c.name));
    if (!s) return movies;
    let d = null;
    try {
      const at = atCinema(s[1], s[2], c.name, "");
      d = await Promise.race([
        (async () => {
          let x = await atDay(at);
          if (x.date !== date) x = await atDay(at, date);
          return x;
        })(),
        delay(8e3).then(() => null)
      ]);
    } catch (_) {
      return movies;
    }
    if (!d || d.date !== date) return movies;
    const tkey = (t) => normTitle(baseTitle(t));
    const out = movies.map((m) => ({ ...m, versions: m.versions.slice() }));
    for (const am of d.movies)
      for (const v of am.versions) {
        const hall = hallKey(v.label);
        const times = v.times.slice();
        if (!hall || !times.length) continue;
        const target = out.find((m) => tkey(m.title) === tkey(am.title));
        if (target && target.versions.some((x) => hallKey(x.label) === hall)) continue;
        const ver = { label: `${v.label}（取自開眼）`, times };
        if (target) target.versions.push(ver);
        else out.push({ title: am.title, runtime: am.runtime, rating: am.rating, versions: [ver] });
      }
    return out;
  }
  var LANG_ONE = { 華: "華語", 國: "華語", 中: "華語", 英: "英語", 日: "日語", 韓: "韓語", 台: "台語", 粵: "粵語", 法: "法語", 德: "德語", 泰: "泰語", 俄: "俄語", 義: "義大利語", 西: "西班牙語" };
  var LANG_MULTI = "中文|華語|國語|西班牙|義大利|葡萄牙|印度|印尼|越南|菲律賓|波蘭|阿拉伯|希伯來|土耳其|荷蘭|瑞典|丹麥|挪威|芬蘭|捷克|希臘|匈牙利|冰島|波斯|馬來|烏克蘭|羅馬尼亞|蒙古|客家|閩南|其他|多元";
  var LANG_L = "(^|[\\s/／‧・·｜|\\-、(（]|[A-Za-z0-9+])";
  var LANG_R = "(?=$|[\\s/／‧・·｜|\\-、)）(（])";
  var LANG_RE = new RegExp(`${LANG_L}(${LANG_MULTI}|[${Object.keys(LANG_ONE).join("")}])(語|文)?版?(?:\\((?:CHI|ENG|JPN|KOR|TWN)\\))?${LANG_R}`, "g");
  var LANG_COMBO = new RegExp(`(^|[\\s/／‧・·｜|\\-])((?:[${Object.keys(LANG_ONE).join("")}]、?){2,})語${LANG_R}`, "g");
  var PREMIUM = /^(IMAX|MX4D|4DX|SCREENX|DOLBY|ATMOS|LUXE|TITAN|ULTRA|DVA|REMMI|巨幕|寬巨)/i;
  function langOf(name, suffix) {
    if (LANG_ONE[name]) return LANG_ONE[name];
    if (name === "中文" || name === "華語" || name === "國語") return "華語";
    if (name === "其他") return "其他語言";
    if (name === "多元") return "多語";
    return name + "語";
  }
  function labelWords(label) {
    let s = String(label || "");
    s = s.replace(LANG_COMBO, (_m, l, cs) => l + cs.replace(/、/g, "").split("").map((c) => LANG_ONE[c]).join(" "));
    s = s.replace(LANG_RE, (m, l, name, suf) => name.length === 1 && !suf && /[A-Za-z0-9]$/.test(l) ? m : l + (/[A-Za-z0-9]$/.test(l) ? " " : "") + langOf(name, suf));
    return s.replace(/(^|[\s/／‧・·｜|\-])(?:2D ?數位|2D|數位版)(?=$|[\s/／‧・·｜|\-]|[^\x00-\x7f])/gi, "$1數位 ");
  }
  var fullFormat = (label) => label.replace(/(^|\s)IV(?=$|\s)/g, "$1INFINITY VISION");
  var tidyLabel = (label) => fullFormat(zhLabel(label));
  function zhLabel(label) {
    const s = labelWords(label).replace(/[‧・·/／]/g, " ").replace(/-(?=\s*(?:\dD|數位|[\u3400-\u9fff]+語(?:$|\s)))/g, " ");
    const toks = s.split(/\s+/).filter(Boolean);
    const out = [];
    for (let k = 0; k < toks.length; k++) {
      const t = toks[k];
      if (t === "數位" && /2D/i.test(label) && toks.some((x) => PREMIUM.test(x))) continue;
      if (/語(言)?$|^數位$/.test(t) && toks.indexOf(t, k + 1) > k) continue;
      out.push(t);
    }
    return out.join(" ");
  }
  var zhMovies = (movies) => splitMono(onlyFilms(movies)).map((m) => ({ ...m, versions: m.versions.map((v) => ({ ...v, label: zhLabel(v.label) })) }));
  async function moviesOf(c, date) {
    const [r] = await Promise.all([moviesOfRaw(c, date), Promise.race([loadOverAll().catch(() => null), delay(1200)])]);
    return { ...r, movies: zhMovies(r.movies).map((m) => {
      const versions = showMark(c.id, date, m.title, m.versions);
      return versions === m.versions ? m : { ...m, versions };
    }) };
  }
  async function moviesOfRaw(c, date) {
    if (c.source === "at") {
      let d = await atDay(c);
      const chain = (await atChainDays(c).catch(() => null) || {})[date];
      if (chain && chain.length) {
        return { movies: await fillRuntimes(chain), booking: d.site, sourceUrl: `${c.url}${date.replace(/-/g, "")}/`, address: d.address || c.address || "" };
      }
      if (d.date !== date) d = await atDay(c, date);
      return { movies: await fillRuntimes(d.movies), booking: d.site, sourceUrl: `${c.url}${date.replace(/-/g, "")}/`, address: d.address || c.address || "" };
    }
    if (c.source === "tw") {
      let d = await twDayOr(c);
      const off = await chainDays(c);
      const extra2 = (off || {})[date] || (off && date === lastNight() ? [] : void 0);
      if (extra2 && d.date !== date && d.dates.indexOf(date) < 0) return { movies: await fillRuntimes(extra2.map((m2) => ({ ...m2, versions: dropEventDup(m2.versions) }))), booking: d.booking, sourceUrl: d.booking || c.url, address: d.address };
      if (extra2 && date === lastNight()) return { movies: await fillRuntimes(extra2.map((m2) => ({ ...m2, versions: dropEventDup(m2.versions) }))), booking: d.booking, sourceUrl: d.booking || c.url, address: d.address };
      const past = date === lastNight() && twOwnDay(c.id) && d.date === todayTPE() ? d : null;
      if (past) d = { ...past, date, movies: [] };
      else if (d.date !== date) {
        const got = await twDay(c, date).catch((e) => {
          if (extra2 && extra2.length) return null;
          throw e;
        });
        if (!got) return { movies: await fillRuntimes(extra2.map((m2) => ({ ...m2, versions: dropEventDup(m2.versions) }))), booking: d.booking, sourceUrl: d.booking || c.url, address: d.address };
        d = got;
      }
      if (d.date && d.date !== date) throw new Error("網站回傳的日期和選擇的不同，請稍後再試");
      if (!(extra2 && OFFICIAL_FIRST.test(c.id))) d = await twNight(c, d);
      const movies = extra2 ? OFFICIAL_FIRST.test(c.id) ? extra2.map((m2) => ({ ...m2, versions: dropEventDup(m2.versions) })) : mergeChain(d.movies, extra2) : d.movies;
      return { movies: await fillRuntimes(extra2 ? movies : await supplementHalls(c, date, movies)), booking: d.booking, sourceUrl: `${TW}/cinemas/${c.id}/${date}/`, address: d.address };
    }
    const m = await multiDay(c);
    return { movies: await fillRuntimes(m.schedules[date] || []), booking: c.url, sourceUrl: c.url, address: c.address || "" };
  }
  var VARIANTS = { 祕: "秘", 臺: "台", 裏: "裡", 艶: "艷", 羣: "群", 峯: "峰", 砲: "炮" };
  var memoStr = (fn) => {
    const m = /* @__PURE__ */ new Map();
    return (t) => {
      const k = String(t || "");
      let v = m.get(k);
      if (v === void 0) {
        if (m.size > 2e4) m.clear();
        v = fn(k);
        m.set(k, v);
      }
      return v;
    };
  };
  var TV_KEY = /^tv:[1-9]\d{0,8}$/;
  var isTv = (k) => typeof k === "string" && TV_KEY.test(k);
  var tvKey = (id) => "tv:" + id;
  var tvId = (k) => isTv(k) ? Number(String(k).slice(3)) : 0;
  var tvMem = /* @__PURE__ */ new Map();
  var tvSeeded = false;
  var tvSaveJob = 0;
  var TV_NAMES = "tv-names.json";
  var TV_NAMES_MAX = 600;
  function tvSeed() {
    if (tvSeeded) return;
    tvSeeded = true;
    try {
      for (const b of JSON.parse(platform().cacheGet(TV_NAMES) || "[]")) if (b && b.id > 0 && b.t && !tvMem.has(b.id)) tvMem.set(b.id, b);
    } catch (_) {
    }
  }
  function tvNote(b) {
    const id = Number(b.id), t = String(b.t || "").trim();
    if (!(id > 0) || !t || isTv(t)) return;
    tvSeed();
    const had = tvMem.get(id), next = { ...had || {}, id, t };
    if (b.y) next.y = b.y;
    if (b.c) next.c = b.c;
    if (b.a !== void 0) next.a = b.a ? 1 : 0;
    if (b.o) next.o = b.o;
    if (b.p && /^\/[\w.-]+$/.test(b.p)) next.p = b.p;
    tvMem.delete(id);
    tvMem.set(id, next);
    if (had && JSON.stringify(had) === JSON.stringify(next)) return;
    if (!tvSaveJob) {
      tvSaveJob = 1;
      delay(800).then(() => {
        tvSaveJob = 0;
        try {
          platform().cacheSet(TV_NAMES, JSON.stringify(Array.from(tvMem.values()).slice(-TV_NAMES_MAX)));
        } catch (_) {
        }
      });
    }
  }
  var tvKnown = (k) => {
    tvSeed();
    return tvMem.get(typeof k === "number" ? k : tvId(k)) || null;
  };
  var shownTitle = (title) => isTv(title) ? (tvKnown(title) || { t: "影集" }).t : title;
  globalThis.__tvName = (s) => isTv(s) ? shownTitle(s) : s;
  var tvTag = (b) => b && b.a ? "TV 動畫" : "影集";
  var normTitle = memoStr((t) => isTv(t) ? t : t.toLowerCase().replace(/[\s:：·・\-–—_＿!！?？,，.。'"’‘“”「」『』《》〈〉＜＞<>()（）\[\]【】／/]/g, "").replace(/[祕臺裏艶羣峯砲]/g, (c) => VARIANTS[c] || c));
  var looseTitle = (t) => normTitle(baseTitle(t)).replace(/^(?:劇場版|電影版|動畫電影)/, "") || normTitle(t);
  function searchTitles(title) {
    title = origTitle(title);
    const out = [];
    const add = (x) => {
      const t = x.replace(/\s+/g, " ").trim();
      if (t && out.indexOf(t) < 0) out.push(t);
    };
    const plain = (x) => x.replace(/[『』「」〈〉《》【】\[\]（）()＜＞<>]/g, " ");
    add(baseTitle(title));
    const first = baseTitle(String(title || "").split(/\s*[+＋]\s*/)[0]);
    add(plain(first));
    add(plain(first).replace(/劇場版/g, " "));
    add(plain(first).replace(/[\s:：\-–—_＿]*[\d一二三四五六七八九十百]*[週周]年\s*$/, ""));
    const ev = stripEventWords(String(title || ""));
    if (ev !== title) {
      add(baseTitle(ev));
      add(plain(baseTitle(ev)));
    }
    return out;
  }
  function looseSameFilm(a, b) {
    const norm = (t) => baseTitle(String(t || "")).normalize("NFKC").toLowerCase().replace(/臺/g, "台").replace(/[祕]/g, "秘").replace(new RegExp("(?<![a-z])(iii|ii|iv)(?![a-z])", "g"), (m) => String({ ii: 2, iii: 3, iv: 4 }[m])).replace(/[^\p{L}\p{N}]/gu, "");
    const x = norm(a), y = norm(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    const digits = (t) => (t.match(/\d+/g) || []).join(",");
    const dx = digits(x), dy = digits(y);
    if (dx && dy && dx !== dy) return 0;
    if (!dx !== !dy) {
      const nd = (t) => t.replace(/\d+/g, "");
      return nd(x) === nd(y) && Array.from(nd(x)).length >= 6 ? 0.9 : 0;
    }
    const part = (t) => (t.match(/第[一二三四五六七八九十\d]+[章話集部季篇]/g) || []).join(",");
    if (part(x) !== part(y) && part(x) && part(y)) return 0;
    const half = (t) => (t.match(/[前後上下]篇|[前後上下]集|完結篇|最終章/g) || []).join(",");
    if (half(x) !== half(y)) return 0;
    if (/^[a-z0-9]+$/.test(x) && /^[a-z0-9]+$/.test(y)) {
      const skip = /^(in|at|the|a|of|cinemas?|movie|film|live|viewing|\d{4})$/;
      const words = (t) => baseTitle(String(t || "")).normalize("NFKC").toLowerCase().split(/[^a-z0-9]+/).filter((w) => w && !skip.test(w)).sort().join(" ");
      const wx = words(a), wy = words(b);
      return wx && wx === wy ? 0.9 : 0;
    }
    const noLatin = (t) => t.replace(/[a-z]/g, "");
    const cx = noLatin(x), cy = noLatin(y);
    const extra2 = [...x.match(/[a-z]+/g) || [], ...y.match(/[a-z]+/g) || []].join(" ");
    const sequelWord = /final|part|chapter|episode|season|vol|next|return|side|after|another/.test(extra2) && x.replace(/[^a-z]/g, "") !== y.replace(/[^a-z]/g, "");
    if (cx.length >= 2 && cx === cy) return sequelWord ? 0 : 0.95;
    const bag = {};
    for (const ch of Array.from(x)) bag[ch] = (bag[ch] || 0) + 1;
    let hit = 0;
    for (const ch of Array.from(y)) if (bag[ch] > 0) {
      bag[ch]--;
      hit++;
    }
    const lx = Array.from(x).length, ly = Array.from(y).length;
    const short = hit / Math.min(lx, ly), long = hit / Math.max(lx, ly);
    return Math.min(lx, ly) >= 5 && short >= 0.85 && long >= 0.85 ? Math.min(0.9, long) : 0;
  }
  var REISSUE_WORDS = "全新|加碼|數位|[248]K|修復|重映|重製|再映|經典|紀念|[\\d一二三四五六七八九十百]*週年";
  var isReissue = (t) => new RegExp(REISSUE_WORDS, "i").test(String(t || ""));
  var DECOR_LEAD = /^\s*(?:[（(\[【][^）)\]】]{1,12}[）)\]】]|[A-Z]\d?-|(?:法文|中文|英文|日文|韓文|台語|國語|粵語)版[-－:：]?)\s*/;
  var DECOR_TAIL = /\s*(?:[（(\[【]\s*(?:真人版|\d{4}|[^）)\]】]{0,8}版)\s*[）)\]】]|[-－:：]?\s*(?:海報)?特別場|[-－:：]?\s*(?:粉絲)?特典場|[-－:：]?\s*LIVE VIEWING|應援場|現場直播|安可重播|特別版|口白場|中文配音版?|(?:日|英|韓|法|國|台)語版)\s*$/;
  var isMono = (t) => /黑白版/.test(String(t || ""));
  var origTitle = (t) => isAudio(t) ? filmTitle(t) : isMono(t) ? monoCut(t).replace(/\s*[\/／]\s*C$/, "") || String(t || "") : String(t || "");
  var monoCut = (t) => String(t || "").replace(/\s*[（(\[【]\s*黑白版\s*[）)\]】]\s*|黑白版/g, " ").replace(/^[\s\-－–—:：]+|[\s\-－–—:：]+$/g, "").replace(/\s+/g, " ");
  var isAudio = (t) => /口述影像/.test(String(t || ""));
  var filmTitle = (t) => {
    const s = String(t || "");
    if (isTv(s)) return s;
    return isAudio(s) ? s.replace(/\s*[（(\[【]\s*口述影像(?:版|場)?\s*[）)\]】]\s*|口述影像(?:版|場)?/g, " ").replace(/^[\s\-－–—:：]+|[\s\-－–—:：]+$/g, "").replace(/\s+/g, " ") || s : s;
  };
  var baseTitle = memoStr(baseTitleRaw);
  function baseTitleRaw(t) {
    if (isTv(t)) return t;
    if (isAudio(t)) {
      const o = filmTitle(t);
      return o !== t ? `${baseTitleRaw(o)} 口述影像` : o.trim();
    }
    if (isMono(t)) {
      const o = monoCut(t);
      return o ? `${baseTitleRaw(o)} 黑白版` : String(t || "").trim();
    }
    let s = String(t || "").replace(/[《》]/g, "").trim();
    for (let i = 0; i < 4; i++) {
      const before = s;
      s = s.replace(DECOR_LEAD, "").replace(DECOR_TAIL, "");
      s = s.replace(new RegExp(`\\s*[（(\\[【][^）)\\]】]*(?:${REISSUE_WORDS})[^）)\\]】]*[）)\\]】]\\s*$`, "i"), "");
      s = s.replace(new RegExp(`[\\s:：\\-–—_＿]*(?:${REISSUE_WORDS})+(?:版本?)?\\s*$`, "i"), "");
      if (s === before) break;
    }
    return s.trim() || String(t || "").trim();
  }
  var TMDB = "https://api.themoviedb.org/3";
  var isV3Key = (t) => /^[0-9a-f]{32}$/i.test(t);
  var TMDB_LINKS = {
    signup: "https://www.themoviedb.org/signup",
    login: "https://www.themoviedb.org/login",
    api: "https://www.themoviedb.org/settings/api",
    request: "https://www.themoviedb.org/settings/api/request"
  };
  function extractTmdbKey(text) {
    const s = String(text || "");
    return (s.match(/eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+/) || s.match(/\b[0-9a-f]{32}\b/i) || [""])[0] || s.trim();
  }
  async function tmdb(path, token) {
    const url = TMDB + path + (isV3Key(token) ? (path.includes("?") ? "&" : "?") + "api_key=" + token : "");
    const headers = { accept: "application/json" };
    if (!isV3Key(token)) headers.Authorization = "Bearer " + token;
    const r = await platform().fetchText(url, headers);
    if (r.status === 401) throw new Error("TMDB 金鑰無效，請到設定重新貼上");
    if (r.status < 200 || r.status >= 300) throw new Error("TMDB 暫時讀不到");
    return JSON.parse(r.body);
  }
  async function tmdbFind(title, token) {
    const q = baseTitle(origTitle(title));
    const key = normTitle(q);
    if (!key || !token) return null;
    const read = () => {
      try {
        return JSON.parse(cacheGet("runtimes.json") || "{}") || {};
      } catch (_) {
        return {};
      }
    };
    const hit = read()[key];
    if (hit && "id" in hit && Date.now() - hit.at < (hit.id ? 30 : 1) * 864e5) return hit.id ? hit : null;
    const found = await tmdb(`/search/movie?language=zh-TW&query=${encodeURIComponent(q)}`, token);
    const results = found?.results || [];
    const pick = results.find((x) => normTitle(x.title) === key || normTitle(x.original_title) === key) || results[0];
    const v = { id: 0, r: 0, p: "", at: Date.now() };
    if (pick?.id) {
      const d = await tmdb(`/movie/${pick.id}?language=zh-TW`, token);
      v.id = pick.id;
      v.r = Number(d?.runtime) || 0;
      v.p = d?.poster_path || pick.poster_path || "";
    }
    const cache2 = read();
    cache2[key] = v;
    cacheSet("runtimes.json", JSON.stringify(cache2));
    return v.id ? v : null;
  }
  async function tmdbRuntime(title, token) {
    return (await tmdbFind(title, token))?.r || 0;
  }
  var extrasCache = {};
  var delay = (ms) => new Promise((r) => {
    const g = globalThis;
    if (typeof g.setTimeout === "function") g.setTimeout(r, ms);
    else g.Timer.schedule(ms, false, r);
  });
  var foreground = 0;
  function foregroundTask(p) {
    foreground++;
    const done = () => {
      foreground--;
    };
    p.then(done, done);
    return p;
  }
  async function waitIdle() {
    while (foreground > 0) await delay(150);
  }
  var readExtras = () => {
    try {
      return JSON.parse(cacheGet("extras.json") || "{}") || {};
    } catch (_) {
      return {};
    }
  };
  var META_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/meta.json";
  var META_APP_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/meta-app.json";
  var CAST_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/cast-now.json";
  var QUICK_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/deck.json";
  var META_CACHE = "meta-app.json";
  var metaOn = true;
  function setMetaEnabled(on) {
    metaOn = on;
  }
  var metaFull = false;
  function setMetaFull(on) {
    metaFull = on;
  }
  var metaMem = null;
  var META_PATCH_KEEP = 3 * 36e5;
  function readMetaPatch() {
    try {
      const d = JSON.parse(cacheGet("meta-patch.json") || "{}");
      for (const k of Object.keys(d)) if (!d[k] || Date.now() - d[k].at > META_PATCH_KEEP) delete d[k];
      return d;
    } catch (_) {
      return {};
    }
  }
  function applyMetaPatch(m) {
    const patch = readMetaPatch(), keys = Object.keys(patch);
    if (!m || !keys.length) return m;
    const movies = { ...m.movies };
    let left = keys.length;
    for (const k of keys) {
      const e0 = movies[k], p = patch[k];
      if (e0 && e0.im && e0.im.id === p.id) {
        delete patch[k];
        left--;
        continue;
      }
      movies[k] = { ...e0 ? { seen: e0.seen, t: e0.t, tn: e0.tn, xa: e0.xa, rda: e0.rda, rta: e0.rta } : {}, ...p.e };
    }
    if (left !== keys.length) {
      try {
        cacheSet("meta-patch.json", JSON.stringify(patch));
      } catch (_) {
      }
    }
    return { ...m, movies };
  }
  var metaPatchPending = () => Object.keys(readMetaPatch()).length > 0;
  async function sourceRelease(title, release) {
    const d = String(release || "").slice(0, 10);
    const e = await metaOf(title).catch(() => null);
    return e && e.rd0 && e.rd === d ? e.rd0 : d;
  }
  function metaPatchIdent(title, im, poster = "") {
    const k = normTitle(title);
    if (!k || !/^tt\d+$/.test(im.id)) return;
    const patch = readMetaPatch();
    patch[k] = { at: Date.now(), id: im.id, e: { im: { id: im.id, name: im.name, year: im.year }, imo: 1, r: {}, ...im.rd ? { rd: im.rd } : {}, ...im.rd0 ? { rd0: im.rd0 } : {}, ...poster ? { p: poster } : {} } };
    try {
      cacheSet("meta-patch.json", JSON.stringify(patch));
    } catch (_) {
    }
    metaMem = null;
    if (im.rd) {
      for (const m of moviesCache || []) if (normTitle(m.title) === k) m.release = im.rd;
    }
    if (im.rd) for (const c of [chainDayCache, movieDayCache, mergedDayCache, twDayCache]) for (const ck of Object.keys(c)) {
      const d = c[ck];
      if (d && typeof d === "object" && typeof d.title === "string" && normTitle(d.title) === k) d.release = im.rd;
    }
  }
  var metaLast = null;
  var preOf = (m) => !m.comingSoon && !!m.release && m.release.slice(0, 10) > todayTPE() && !comboIs(m.title);
  function fixListRelease(m) {
    if (m) metaLast = m;
    const movies = metaLast && metaLast.movies;
    if (!movies || !moviesCache) return;
    for (const x of moviesCache) {
      const e = movies[normTitle(x.title)] || movies[normTitle(baseTitle(x.title))];
      if (e && e.rd && e.rd0 && x.release === e.rd0) {
        x.release = e.rd;
        x.pre = preOf(x);
      }
    }
    fixListRuntime();
  }
  function loadMeta(early = false) {
    if (!metaOn) return Promise.resolve(null);
    const wait = metaPatchPending();
    if (metaMem && Date.now() - metaMem.at < (wait ? 3e5 : 18e5)) {
      if (!early) metaMem.arm();
      return metaMem.job;
    }
    const clock = earlyClock(early);
    const fresh = (m) => {
      const out = applyMetaPatch(m && m.movies && usable(m.updated, 3 * 864e5) ? m : null);
      if (out) for (const k of Object.keys(out.movies)) {
        if (isMono(k)) out.movies[k].r = {};
        const o = isAudio(k) ? out.movies[filmTitle(k)] : null;
        if (o) out.movies[k] = o;
      }
      fixListRelease(out);
      return out;
    };
    let net = null;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet(META_CACHE) || cacheGet("meta2.json") || "null");
      } catch (_) {
      }
      if (disk && Date.now() - keptAt(META_CACHE, disk.at) < (wait ? 3e5 : 36e5)) return fresh(disk.data);
      const held = disk && disk.data && typeof disk.data.movies === "object" ? disk : null;
      if (held && !wait && !(Date.now() - held.data.updated > DATA_HOURLY_MS) && await dataSame(META_CACHE, META_CACHE, held.at, 36e5).catch(() => false)) return fresh(held.data);
      net = (async () => {
        const t = "?t=" + Math.floor(Date.now() / (wait ? 3e5 : 18e5));
        let r = await dataGet((metaFull ? META_URL : META_APP_URL) + t);
        if (r.status === 404 && !metaFull) r = await dataGet(META_URL + t);
        if (r.status !== 200) return null;
        if (held && r.v && r.v === heldVer(META_CACHE, held.at)) {
          dataKeep(META_CACHE, META_CACHE, held.at, r.v, wait ? 3e5 : 36e5);
          return held.data;
        }
        const data = JSON.parse(r.body);
        if (!data || typeof data.movies !== "object") return null;
        const now = Date.now();
        cacheSet(META_CACHE, JSON.stringify({ at: now, data }));
        dataNote(META_CACHE, now, r.v);
        if (cacheGet("meta2.json")) cacheSet("meta2.json", "");
        return data;
      })().catch(() => null);
      const got = await unlessDown(Promise.race([net, clock.after(4e3)]), held).catch(() => null);
      return fresh(got || (disk ? disk.data : null));
    })();
    const mem = metaMem = { at: Date.now(), job, arm: clock.arm };
    trackLate("meta", job, () => net, (x) => {
      const m = metaMem === mem ? fresh(x) : x;
      if (metaMem === mem) {
        if (m) mem.job = Promise.resolve(m);
        else mem.at = Date.now() - 18e5 + MISS_RETRY;
      }
      return m;
    });
    return job;
  }
  var baseIdx = /* @__PURE__ */ new WeakMap();
  function metaByBase(movies, title, release) {
    let idx = baseIdx.get(movies);
    if (!idx) {
      idx = /* @__PURE__ */ new Map();
      for (const k2 of Object.keys(movies)) {
        const id = movies[k2].im?.id, ck = communityKey(k2);
        if (!id || ck === k2) continue;
        const old = idx.get(ck);
        if (old === void 0) idx.set(ck, k2);
        else if (old && movies[old].im?.id !== id) idx.set(ck, "");
      }
      baseIdx.set(movies, idx);
    }
    const k = idx.get(communityKey(title));
    if (!k) return null;
    const y = Number(posterYear(release)), near = (n) => !!n && Math.abs(n - y) <= 1;
    return !y || near(Number(posterYear(releaseOf(k)))) || near(Number(movies[k].im?.year) || 0) ? movies[k] : null;
  }
  async function metaOf(title, release) {
    title = filmTitle(title);
    const m = await loadMeta();
    if (!m && metaOn) lateAsked = true;
    const e = m && (m.movies[normTitle(title)] || m.movies[normTitle(baseTitle(title))] || metaByBase(m.movies, title, release)) || null;
    if (e && release && /\d{4}/.test(release) && yearRatingsLatest) {
      const rec = yearRatingsLatest.ratings[yearRatingKey(title, release)];
      const metaId = (String(e.r && e.r.imdb && e.r.imdb.url || "").match(/tt\d+/) || [])[0] || "";
      if (rec && rec.id && metaId && rec.id !== metaId) {
        await Promise.race([loadOverAll().catch(() => null), delay(1200)]);
        const io = identOverNow[overKeyOf(title, release)];
        if (!(io && (io.id === metaId || e.im && io.id === e.im.id))) return null;
      }
    }
    return e;
  }
  async function movieExtras(title, slug, release) {
    const hasToken = !!((await loadSettings()).tmdbToken || "").trim();
    const k = (hasToken ? "t|" : "n|") + (slug || "") + "|" + title;
    return (extrasCache[k] ||= (async () => {
      const ck = (hasToken ? "t|" : "n|") + normTitle(title);
      const read = readExtras;
      const hit0 = read()[ck];
      const hit = hit0 && hit0.pv !== POSTER_V ? { ...hit0, poster: "" } : hit0;
      const stale = hit && hit.v !== EXTRAS_V && true;
      const ttl = stale ? 0 : hit?.poster && hit?.trailerName ? 7 * 864e5 : 864e5;
      const me = await metaOf(title, release);
      if (me && me.tn && me.t) return { poster: normImageUrl(me.p || (hit && !(me.xa && me.xa > hit.at) ? hit.poster : "") || ""), trailer: me.t, trailerName: me.tn };
      if (hit && Date.now() - hit.at < ttl) return { poster: hit.poster, trailer: hit.trailer, trailerName: hit.trailerName };
      const out = await findExtras(title, slug, release);
      const all = read();
      for (const [key, v] of Object.entries(all)) if (Date.now() - v.at > 7 * 864e5) delete all[key];
      const { err: _e, ...keep } = out;
      const flaky = !out.trailerName && /讀不到|連線|回應 \d|逾時|失敗/.test(out.err || "");
      all[ck] = { ...keep, at: Date.now() - (flaky ? 23 * 36e5 : 0), v: EXTRAS_V, pv: POSTER_V };
      cacheSet("extras.json", JSON.stringify(all));
      return out;
    })()).then(async (r) => {
      const nk = normTitle(title);
      const yy = release && /\d{4}/.test(release) ? release.slice(0, 4) : "";
      const serverSure = await yearPosterOf(title, yy);
      const sure = serverSure && /^\/[\w.-]+$/.test(serverSure) ? "https://image.tmdb.org/t/p/w342" + serverSure : yy ? "" : yearPosterSeen[nk];
      const fin = posterFinalGet(title, release);
      if (!fin && !sure && r.poster && await yearBlank(title, release)) return { ...r, poster: "" };
      return fin ? { ...r, poster: fin } : sure ? { ...r, poster: sure, posterKind: "poster" } : r;
    });
  }
  var EXTRAS_V = 12;
  var cardImgOk = (u) => /^https:\/\/image\.tmdb\.org\//.test(u) || /^https:\/\/raw\.githubusercontent\.com\/morgan91204\/scriptable-movie-schedule\/img\//.test(u) || /^https:\/\/www\.atmovies\.com\.tw\/photo\d*\/[\w-]{1,40}\/[\w.-]{1,80}\.(?:jpe?g|png|webp)$/i.test(u) || /^https:\/\/m\.media-amazon\.com\/images\/[A-Z]\/[\w@.,-]{1,200}\.(?:jpe?g|png|webp)$/i.test(u);
  function normImageUrl(u) {
    let s = String(u || "").trim().replace(/&amp;/g, "&").replace(/\\\//g, "/");
    if (s.startsWith("//")) s = "https:" + s;
    s = s.replace(/^http:\/\//i, "https://");
    const pw = s.match(/^https?:\/\/(?:www\.)?photowant\.com\/photo\d*\/(f\w+)\//);
    if (pw) s = `${AT}/photo101/${pw[1]}/pl_${pw[1]}.jpg`;
    return s;
  }
  var posterMem = {};
  var TWP_KEEP = 7 * 864e5;
  var TWP_MISS = 864e5;
  function twPosterSaved() {
    try {
      return JSON.parse(cacheGet("twposter.json") || "{}") || {};
    } catch (_) {
      return {};
    }
  }
  function twPosterSave(slug, u, gone) {
    const all = twPosterSaved(), now = Date.now();
    for (const [k, v] of Object.entries(all)) if (now - v.at > TWP_KEEP) delete all[k];
    all[slug] = { u, at: now, ...gone ? { x: 1 } : {} };
    cacheSet("twposter.json", JSON.stringify(all));
  }
  function twPoster(slug) {
    return posterMem[slug] ||= (async () => {
      if (isChainSlug(slug)) throw new Error("no page");
      const path = encodeURIComponent(slug).replace(/%3A/gi, ":");
      const url = `${TW}/movies/${path}/`;
      if (movieDayCache[url]?.image) return movieDayCache[url].image;
      const saved = twPosterSaved()[slug];
      if (saved && Date.now() - saved.at < (saved.u ? TWP_KEEP : TWP_MISS)) {
        if (saved.x) throw new Error("no page");
        return saved.u;
      }
      const r = await get(url);
      if (!r.ok) {
        if (r.status === 404) twPosterSave(slug, "", true);
        throw new Error("no page");
      }
      const img = normImageUrl((r.body.match(/property="og:image"\s+content="([^"]+)"/) || r.body.match(/"image":"([^"]+)"/) || [])[1] || "");
      const out = /og-default/.test(img) ? "" : img;
      twPosterSave(slug, out, false);
      return out;
    })();
  }
  var atIndexMem = null;
  function atMovieIndex() {
    return atIndexMem ||= (async () => {
      try {
        const c = JSON.parse(cacheGet("at-movies.json") || "null");
        if (c && Date.now() - c.at < 864e5 && c.idx) return c.idx;
      } catch (_) {
      }
      const idx = {};
      await Promise.all(
        ["now", "new", "next", "next2", "now2"].map(async (p) => {
          const url = `${AT}/movie/${p}/`;
          const html = await getText(url).catch(() => getText(url).catch(() => ""));
          for (const [, id, t] of html.matchAll(/<a[^>]*href="\/movie\/(f[a-z0-9]+)\/"[^>]*>\s*([^<]{1,60}?)\s*<\/a>/g)) {
            const n = normTitle(t), b = normTitle(baseTitle(t)), l = looseTitle(t);
            if (n) idx[n] ||= id;
            if (b) idx[b] ||= id;
            if (l) idx[l] ||= id;
          }
        })
      );
      if (Object.keys(idx).length) cacheSet("at-movies.json", JSON.stringify({ at: Date.now(), idx }));
      return idx;
    })();
  }
  var atPageMem = {};
  var atPage = (id) => atPageMem[id] ||= getText(`${AT}/movie/${id}/`);
  async function atMovieId(title, posterUrl) {
    const fromPoster = (posterUrl.match(/\/photo\d*\/(f\w+)\//) || [])[1];
    if (fromPoster) return fromPoster;
    const idx = await atMovieIndex();
    return matchIndex(idx, title);
  }
  function matchIndex(idx, title) {
    const n = normTitle(title), b = normTitle(baseTitle(title)), l = looseTitle(title);
    if (idx[n] || idx[b] || idx[l]) return idx[n] || idx[b] || idx[l];
    for (const k of [b, l]) {
      if (k.length < 8) continue;
      const hit = Object.keys(idx).find((x) => x.length >= 8 && (x.startsWith(k) || k.startsWith(x)));
      if (hit) return idx[hit];
    }
    return "";
  }
  async function atPoster(title) {
    const id = await atMovieId(title, "");
    if (!id) return "";
    const html = await atPage(id);
    const og = (html.match(/property="og:image"\s+content="([^"]+)"/) || [])[1] || "";
    return og ? normImageUrl(og) : "";
  }
  async function atYearHint(title, slug, en) {
    if (isReissue(title)) return 0;
    const known = () => 0;
    try {
      const poster = await Promise.race([moviePoster(title, slug, en), delay(1500).then(() => "")]);
      const id = await atMovieId(title, poster || "");
      if (!id) return known();
      const html = await Promise.race([atPage(id), delay(3500).then(() => "")]);
      const m = html.match(/上映日期[:：]?(?:\s|<[^>]*>|&nbsp;)*(\d{4})/);
      return m ? Number(m[1]) : known();
    } catch (_) {
      return known();
    }
  }
  var runtimeIdMem = {};
  function filmRuntime(title, release) {
    const key = communityKey(title) + "|" + String(release || "").slice(0, 4);
    return runtimeIdMem[key] ||= (async () => {
      const ro = runtimeOver(title, release);
      if (ro) return ro.rt;
      const cf = catalogHit(title, release);
      if (cf && cf.rt) return cf.rt;
      const id = await filmIdOf(title, release).catch(() => null);
      const tt = id && /^tt\d+$/.test(id.fid) && !(id.multi && !/\d{4}/.test(String(release || ""))) ? id.fid : "";
      if (!tt) return 0;
      let disk = {};
      try {
        disk = JSON.parse(cacheGet("runtimes-id.json") || "{}") || {};
      } catch (_) {
      }
      const hit = disk[tt];
      if (hit && Date.now() - hit.at < (hit.r ? 30 : 1) * 864e5) return hit.r;
      const r = await socialCall("film-rt", { imdb: tt });
      if (r.status !== 200 || !r.data) throw new Error("rt " + r.status);
      const rt = Number(r.data.rt) || 0;
      disk[tt] = { r: rt, at: Date.now() };
      const keys = Object.keys(disk);
      if (keys.length > 800) for (const k of keys.sort((a, b) => disk[a].at - disk[b].at).slice(0, keys.length - 800)) delete disk[k];
      try {
        cacheSet("runtimes-id.json", JSON.stringify(disk));
      } catch (_) {
      }
      return rt;
    })().catch(() => {
      delete runtimeIdMem[key];
      return 0;
    });
  }
  var runtimeMem = {};
  function movieRuntime(title, slug, en) {
    const k = normTitle(title);
    return runtimeMem[k] ||= (async () => {
      const read = () => {
        try {
          return JSON.parse(cacheGet("runtimes.json") || "{}") || {};
        } catch (_) {
          return {};
        }
      };
      const ro = runtimeOver(title);
      if (ro) return ro.rt ? { runtime: ro.rt, from: "片刻" } : null;
      const hit = read()["at|" + k];
      if (hit && Date.now() - hit.at < (hit.r ? 30 : 1) * 864e5) return hit.r ? { runtime: hit.r, from: hit.from } : null;
      const me = await metaOf(title);
      if (me && me.rt) return { runtime: me.rt, from: me.rf || "開眼電影網" };
      let out = null;
      const byId = await Promise.race([filmRuntime(title, releaseOf(title) || void 0), delay(4e3).then(() => 0)]).catch(() => 0);
      if (byId) out = { runtime: byId, from: "TMDB" };
      const token = out ? "" : ((await loadSettings()).tmdbToken || "").trim();
      if (token) {
        for (const q of [title, en].filter(Boolean)) {
          const r = await tmdbRuntime(q, token).catch(() => 0);
          if (r) {
            out = { runtime: r, from: "TMDB" };
            break;
          }
        }
      }
      if (!out) {
        try {
          const id = await atMovieId(title, await moviePoster(title, slug, en).catch(() => ""));
          const m = id ? (await atPage(id)).match(/片長[:：]\s*(\d{2,3})\s*分/) : null;
          if (m) out = { runtime: Number(m[1]), from: "開眼電影網" };
        } catch (_) {
        }
      }
      const all = read();
      all["at|" + k] = { r: out?.runtime || 0, from: out?.from || "", at: Date.now() };
      cacheSet("runtimes.json", JSON.stringify(all));
      return out;
    })();
  }
  async function findPoster(title, slug, en, release, quick = false) {
    let p = await twPoster(slug || title).catch(() => "");
    if (p) return p;
    const list = await loadMovies();
    const key = normTitle(title), bkey = normTitle(baseTitle(title));
    const lkey = looseTitle(title);
    const cands = list.filter((m) => m.slug !== (slug || title) && (normTitle(m.title) === key || normTitle(baseTitle(m.title)) === bkey || looseTitle(m.title) === lkey || bkey.length >= 8 && normTitle(baseTitle(m.title)).startsWith(bkey)));
    for (const c of cands) {
      p = await twPoster(c.slug).catch(() => "");
      if (p) return p;
    }
    p = await atPoster(title).catch(() => "");
    if (p || quick) return p;
    p = await imdbPoster(title, slug, en, release).catch(() => "");
    if (p) return p;
    const token = ((await loadSettings()).tmdbToken || "").trim();
    if (!token) return "";
    const hit = await tmdbFind(title, token).catch(() => null) || (en ? await tmdbFind(en, token).catch(() => null) : null);
    return hit?.p ? "https://image.tmdb.org/t/p/w500" + hit.p : "";
  }
  var IMDB_KIND = { movie: "", tvMovie: "電視電影", video: "影片", short: "短片", tvShort: "短片", videoGame: "遊戲／互動", tvSeries: "影集", tvMiniSeries: "迷你影集", tvSpecial: "電視特別節目", tvEpisode: "單集", musicVideo: "音樂錄影帶" };
  var imdbHitOf = (x) => {
    const u = String(x?.i?.imageUrl || "");
    return { id: String(x.id), name: String(x.l || ""), year: Number(x.y) || 0, who: String(x.s || ""), kind: IMDB_KIND[String(x.qid || "")] ?? String(x.q || ""), poster: /^https:\/\/m\.media-amazon\.com\//.test(u) ? u.replace(/\._V1_.*?(\.\w+)$/, "._V1_UX500_$1") : "" };
  };
  async function imdbSearch(q, years = []) {
    const id = (q.match(/tt\d{6,10}/) || [""])[0];
    const key = id || q.toLowerCase().replace(/[\\/?#%]/g, " ").trim();
    if (!key) return [];
    const ask = async (k) => {
      const res = await platform().fetchText(`https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(k)}.json`, { "User-Agent": UA });
      if (res.status !== 200) throw new Error("IMDb 暫時讀不到，稍後再試");
      return JSON.parse(res.body).d || [];
    };
    const extra2 = id || /\b(?:19|20)\d\d\b/.test(key) ? [] : Array.from(new Set(years.filter((y) => y > 1900 && y < 2100))).slice(0, 3);
    const [main, ...more] = await Promise.all([ask(key), ...extra2.map((y) => ask(`${key} ${y}`).catch(() => []))]);
    const seen = /* @__PURE__ */ new Set(), out = [];
    for (const x of [...main, ...more.flat()]) {
      const xid = String(x.id || "");
      if (!/^tt\d+$/.test(xid) || seen.has(xid) || id && xid !== id || /^podcast/.test(String(x.qid || ""))) continue;
      seen.add(xid);
      out.push(imdbHitOf(x));
    }
    const norm = (t) => t.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, " ").trim();
    const want = norm(key);
    return out.map((x, i) => ({ x, i, hit: !id && norm(x.name) === want ? 0 : 1 })).sort((p, q2) => p.hit - q2.hit || p.i - q2.i).map((e) => e.x).slice(0, 20);
  }
  async function imdbById(id) {
    if (!/^tt\d{6,10}$/.test(id)) return null;
    const res = await platform().fetchText(`https://v3.sg.media-imdb.com/suggestion/x/${id}.json`, { "User-Agent": UA });
    const hit = (JSON.parse(res.body).d || []).find((x) => x.id === id);
    return hit ? imdbHitOf(hit) : null;
  }
  async function imdbRuntime(id) {
    if (!/^tt\d{6,10}$/.test(id)) return 0;
    const ok = (n) => n >= 1 && n <= 600 ? Math.round(n) : 0;
    try {
      const q = `{ title(id:"${id}"){ runtime{seconds} } }`;
      const r = await platform().fetchText(`${IMDB_GQL}?query=${encodeURIComponent(q)}`, { "User-Agent": UA, "content-type": "application/json", "x-imdb-client-name": "imdb-web-next-localized", Referer: "https://www.imdb.com/" });
      if (r.status >= 200 && r.status < 300) {
        const s = Number(JSON.parse(r.body)?.data?.title?.runtime?.seconds) || 0;
        if (s) return ok(s / 60);
      }
    } catch (_) {
    }
    try {
      const r = await platform().fetchText(`https://www.imdb.com/title/${id}/`, { "User-Agent": UA, "accept-language": "en-US" });
      const d = r.status === 200 ? r.body.match(/"duration"\s*:\s*"PT(?:(\d+)H)?(?:(\d+)M)?"/) || null : null;
      if (d) return ok((Number(d[1]) || 0) * 60 + (Number(d[2]) || 0));
    } catch (_) {
    }
    return 0;
  }
  async function tmdbOfImdb(tt) {
    const r = await socialCall("genre-tt", { tt });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了");
    if (r.status !== 200 || !r.data) throw new Error("TMDB 暫時查不到");
    return r.data.hit || null;
  }
  async function tmdbRuntimeOf(tid) {
    const r = await socialCall("genre-rt", { tid }).catch(() => null);
    return r && r.status === 200 && r.data ? Number(r.data.rt) || 0 : 0;
  }
  async function tmdbDirOf(tid) {
    const r = await socialCall("genre-rt", { tid }).catch(() => null);
    return r && r.status === 200 && r.data ? String(r.data.d || "") : "";
  }
  async function imdbPoster(title, slug, en, release) {
    const r = await movieRatings(title, en, slug, release);
    const id = (r.imdb?.url.match(/tt\d+/) || [])[0];
    if (!id) return "";
    const res = await platform().fetchText(`https://v3.sg.media-imdb.com/suggestion/x/${id}.json`, { "User-Agent": UA });
    const hit = (JSON.parse(res.body).d || []).find((x) => x.id === id);
    const u = String(hit?.i?.imageUrl || "");
    return /^https:\/\/m\.media-amazon\.com\//.test(u) ? u.replace(/\._V1_.*?(\.\w+)$/, "._V1_UX500_$1") : "";
  }
  var posterBusy = 0;
  var posterQueue = [];
  async function posterLane(job) {
    if (posterBusy >= 4) await new Promise((go) => posterQueue.push(go));
    else posterBusy++;
    try {
      return await job();
    } finally {
      const next = posterQueue.shift();
      if (next) next();
      else posterBusy--;
    }
  }
  var posterOnly = {};
  var POSTER_V = 3;
  function posterCached(nk, yy, newerThan) {
    const all = readExtras();
    const key = nk + (yy ? "|" + yy : "");
    const ok = (r) => !!r && r.pv === POSTER_V && !(newerThan && newerThan > r.at && r.poster);
    const isThumb = (u) => /ytimg\.com/.test(u);
    const p = all["p|" + key], l = all["l|" + key];
    const age = (r) => Date.now() - r.at;
    const good = [ok(p) && p.poster && !isThumb(p.poster) && age(p) < 7 * 864e5 ? p.poster : "", ok(l) && l.poster && !isThumb(l.poster) && age(l) < 30 * 864e5 ? l.poster : ""].find(Boolean) || "";
    const thumb = [p, l].map((r) => ok(r) && r.poster && isThumb(r.poster) ? r.poster : "").find(Boolean) || "";
    return { url: good ? normImageUrl(good) : "", thumb: thumb ? normImageUrl(thumb) : "", freshP: ok(p) && age(p) < 864e5, freshL: ok(l) && age(l) < 3 * 864e5 };
  }
  function posterRemember(kind, nk, yy, poster) {
    const latest = readExtras();
    latest[kind + "|" + nk + (yy ? "|" + yy : "")] = { poster, trailer: "", trailerName: "", at: Date.now(), v: EXTRAS_V, pv: POSTER_V };
    cacheSet("extras.json", JSON.stringify(latest));
  }
  var posterFinal = {};
  var posterYear = (release) => release && /\d{4}/.test(release) ? release.slice(0, 4) : "";
  function posterFinalGet(title, release) {
    const m = posterFinal[normTitle(title)];
    if (!m) return "";
    const ks = Object.keys(m);
    const y = posterYear(release);
    return m[y] || (ks.length === 1 && (!y || !ks[0] || Math.abs(Number(y) - Number(ks[0])) <= 1) ? m[ks[0]] : "");
  }
  function posterFinalSet(title, release, u) {
    if (u) (posterFinal[normTitle(title)] ||= {})[posterYear(release)] = u;
    return u;
  }
  var posterDone = {};
  function posterReady(title, slug) {
    return posterDone[(slug || "") + "|" + title];
  }
  async function posterGiven(title, url, release) {
    const ov = await posterOver(title, release);
    if (ov) return ov === "-" ? "" : ov;
    const u = normImageUrl(url || "");
    return u ? posterFinalSet(title, release || releaseOf(title) || void 0, u) : "";
  }
  var posterLightMem = {};
  var SEATS_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/seats.json";
  var SEAT_CINEMAS = {
    "vieshow-songren": "vscinemas-muvie-taipei",
    "vieshow-qsquare": "vscinemas-jingzhan",
    "vieshow-xinyi": "vscinemas-xinyi",
    "vieshow-lalaport-nangang": "vscinemas-nangang",
    "vieshow-ximending": "vscinemas-ximen",
    "showtime-dajudan": "showtimes-dajudan",
    "spot-taipei": "spot-taipei",
    "eslite-cinema": "eslite",
    "miramar-cinema": "miramar-dazhi",
    "showtime-nangang": "century-nangang",
    "showtime-ximending": "century-ximen",
    "jintri-showtime": "century-ximen",
    "true-good-beauty": "re:真善美",
    "lux-cinema": "lux",
    "ambassador-changchun": "ambassador-taipei-changchun",
    "vieshow-linkou": "vscinemas-linkou",
    "vieshow-banqiao": "vscinemas-banciao",
    "vieshow-zhonghe": "vscinemas-zhonghe",
    "vieshow-xindian-yulon": "vscinemas-xindian",
    "shinkong-taoyuan": "skcinemas-taoyuan",
    "vieshow-hsinchu": "vscinemas-hsinchu-bigcity",
    "vieshow-tigercity": "vscinemas-muvie-taichung",
    "vieshow-tainan": "vscinemas-tainan-nanfang",
    "vieshow-tainan-fe21": "vscinemas-tainan"
  };
  var seatsMem = null;
  function loadSeats() {
    return seatsMem ||= (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("seats.json") || "null");
      } catch (_) {
      }
      if (disk && disk.d && Date.now() - keptAt("seats.json", disk.at) < 24 * 36e5) return disk.d;
      try {
        if (disk && disk.d && await dataSame("seats.json", "seats.json", disk.at, 24 * 36e5)) return disk.d;
        const r = await dataGet(SEATS_URL + "?t=" + Math.floor(Date.now() / 36e5), disk);
        if (disk && disk.d && r.status === 200 && r.v && r.v === heldVer("seats.json", disk.at)) {
          dataKeep("seats.json", "seats.json", disk.at, r.v, 24 * 36e5);
          return disk.d;
        }
        const d = r.status === 200 ? JSON.parse(r.body) : null;
        if (d && Array.isArray(d.list)) {
          const now = Date.now();
          cacheSet("seats.json", JSON.stringify({ at: now, d }));
          dataNote("seats.json", now, r.v);
          return d;
        }
      } catch (_) {
      }
      return disk ? disk.d : null;
    })();
  }
  var seatHallKey = (s) => String(s || "").toLowerCase().replace(/\s+/g, "").replace(/^第/, "").replace(/影?廳$/, "");
  var seatSpec = (s) => {
    const t = String(s || "").toLowerCase().replace(/\s+/g, "");
    return /imax/.test(t) ? "imax" : /dolby|杜比/.test(t) ? "dolby" : /4dx/.test(t) ? "4dx" : /titan|泰坦/.test(t) ? "titan" : /screenx/.test(t) ? "screenx" : "";
  };
  function seatTips(d, c, seat, version) {
    const halls = [];
    if (d) for (const x of d.list) {
      const to = SEAT_CINEMAS[x.slug];
      if (to && (to.startsWith("re:") ? new RegExp(to.slice(3)).test(c.name) : to === c.id)) halls.push(...x.halls);
    }
    if (!halls.length) return { halls, hit: [] };
    const hm = String(seat || "").match(/(第?\s*\d+|[A-Za-z]+|[\u4e00-\u9fff]{1,4})\s*廳/);
    const spec = seatSpec(version);
    let hit = [];
    if (hm) {
      const k = seatHallKey(hm[0]);
      hit = halls.filter((h) => seatHallKey(h.h) === k).sort((a, b) => +!a.r - +!b.r);
      if (hit.length > 1 && spec) hit = hit.filter((h) => seatSpec(h.f) === spec);
      else if (hit.length > 1) hit = hit.filter((h) => !seatSpec(h.f)).concat(hit.filter((h) => seatSpec(h.f))).slice(0, 1);
    } else if (spec) hit = halls.filter((h) => seatSpec(h.f) === spec || seatSpec(h.h) === spec);
    return { halls, hit };
  }
  var SEAT_HALL = /(第?\s*[A-Za-z0-9]+|[\u4e00-\u9fff]{1,4})\s*廳/;
  var SEAT_ONE = new RegExp("(?<![A-Za-z0-9])(?:([A-Za-z]{1,2}|\\d{1,2})\\s*排\\s*)?([A-Za-z]{1,2})?(\\d{1,3})(?:\\s*[-~～–—至到]\\s*([A-Za-z]{1,2})?(\\d{1,3}))?(?![A-Za-z0-9樓廳排])\\s*(號)?", "g");
  function seatParse(text) {
    let t = String(text || "").replace(/[\uff01-\uff5e]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/\s+/g, " ").trim().slice(0, 60);
    const hm = t.match(SEAT_HALL);
    const hall = hm ? hm[0].replace(/\s+/g, "") : "";
    if (hm) t = (t.slice(0, hm.index) + " " + t.slice(hm.index + hm[0].length)).trim();
    const seats = [];
    let row = "";
    const add = (r, n) => {
      const no = String(n);
      if (n > 0 && seats.length < 20 && !seats.some((x) => x.row === r && x.no === no)) seats.push({ row: r, no });
    };
    const rest = t.replace(SEAT_ONE, (all, r1, r2, n1, r3, n2, hao) => {
      const r = String(r1 || r2 || "").toUpperCase();
      if (!r && !row && !hao && !n2) return all;
      if (r3 && r && String(r3).toUpperCase() !== r) {
        add(r, Number(n1));
        add(String(r3).toUpperCase(), Number(n2));
        row = String(r3).toUpperCase();
        return "";
      }
      if (r) row = r;
      const a = Number(n1), b = n2 ? Number(n2) : a;
      if (b >= a && b - a <= 11) for (let i = a; i <= b; i++) add(row, i);
      else {
        add(row, a);
        add(row, b);
      }
      return "";
    }).replace(/^[\s、,，;；\/／和及與&+]+|[\s、,，;；\/／和及與&+]+$/g, "").replace(/\s*[、,，;；\/／和及與&+]\s*(?=[、,，;；\/／和及與&+]|$)/g, "").replace(/\s+/g, " ").trim();
    return { hall, seats, rest: /^[、,，;；\/／和及與&+\s號]*$/.test(rest) ? "" : rest };
  }
  var seatList = (text) => seatParse(text).seats.map((x) => (x.row ? x.row + "排" : "") + x.no + "號");
  function seatTidy(text) {
    const p = seatParse(text);
    const rows = [];
    for (const x of p.seats) if (rows.indexOf(x.row) < 0) rows.push(x.row);
    const seats = rows.map((r) => (r ? r + "排" : "") + p.seats.filter((x) => x.row === r).map((x) => x.no).join("、") + "號").join(" ");
    return [p.hall, p.rest, seats].filter(Boolean).join(" ");
  }
  function seatWithHall(text, hall) {
    const p = seatParse(text);
    return seatTidy([hall, p.hall ? String(text).replace(SEAT_HALL, " ") : text].join(" "));
  }
  var seatRowLabel = (r) => r ? `${r.replace(/\s*[~～]\s*/g, "–")} 排` : "—";
  var POSTERS_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/posters.json";
  var adminKnown = (title, release) => {
    const io = release ? identOverNow[overKeyOf(title, release)] : null;
    return !!(io && /^tt\d+$/.test(io.id));
  };
  var yearBlank = async (title, release) => {
    if (!release || !/\d{4}/.test(release)) return false;
    const yr = yearRatingsLatest || await Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]);
    return !!yr && !!(yr.ratings[yearRatingKey(title, release)] || {}).no;
  };
  var yearPostersMem = null;
  async function yearPosterOf(title, yy) {
    title = filmTitle(title);
    if (!yy) return "";
    await Promise.race([loadOverAll().catch(() => null), delay(1200)]);
    const io = identOverNow[overKeyOf(title, yy)];
    if (io && io.nt === 1) return "";
    const yp = await yearPosters();
    return yp[normTitle(title) + "|" + yy] || posterIdxOf(yp).base.get(communityKey(title) + "|" + yy) || "";
  }
  function yearPosters() {
    return yearPostersMem ||= (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("posters.json") || "null");
      } catch (_) {
      }
      if (disk && disk.posters && Date.now() - keptAt("posters.json", disk.at) < 24 * 36e5) return disk.posters;
      try {
        if (disk && disk.posters && await dataSame("posters.json", "posters.json", disk.at, 24 * 36e5)) return disk.posters;
        const r = await dataGet(POSTERS_URL + "?t=" + Math.floor(Date.now() / 36e5), disk);
        if (disk && disk.posters && r.status === 200 && r.v && r.v === heldVer("posters.json", disk.at)) {
          dataKeep("posters.json", "posters.json", disk.at, r.v, 24 * 36e5);
          return disk.posters;
        }
        const d = r.status === 200 ? JSON.parse(r.body) : null;
        if (d && d.posters && typeof d.posters === "object") {
          const now = Date.now();
          cacheSet("posters.json", JSON.stringify({ at: now, posters: d.posters }));
          dataNote("posters.json", now, r.v);
          return d.posters;
        }
      } catch (_) {
      }
      return disk && disk.posters ? disk.posters : {};
    })();
  }
  var yearPosterSeen = {};
  var festStillGiven = {};
  async function festStill(title) {
    const k = communityKey(title);
    if (festStillGiven[k]) return festStillGiven[k];
    if (!await festivalMaybe(k)) return "";
    const list = festivalsNow.length ? festivalsNow : await Promise.race([loadFestivals().catch(() => []), delay(1500).then(() => [])]);
    let best = "", at = "";
    for (const f of list) {
      const film = f.films.find((x) => x.poster && communityKey(x.title) === k);
      if (film && f.start > at) {
        best = normImageUrl(film.poster || "");
        at = f.start;
      }
    }
    return best;
  }
  function isFestStill(title, url) {
    const k = communityKey(title);
    if (!url) return false;
    if (festStillGiven[k] === url) return true;
    return festivalsNow.some((f) => f.films.some((x) => x.poster && communityKey(x.title) === k && normImageUrl(x.poster) === url));
  }
  function festPoster(title, still) {
    const u = normImageUrl(still || "");
    if (u) festStillGiven[communityKey(title)] = u;
    return posterLight(title);
  }
  async function releaseGuess(title) {
    let r = releaseOf(title);
    if (r) return r;
    await Promise.race([Promise.all([loadMovies().catch(() => null), loadBoxOffice().catch(() => null)]), delay(2e3)]);
    r = releaseOf(title);
    if (r) return r;
    return latestPosterYear(await yearPosters().catch(() => ({})), normTitle(title));
  }
  var posterIdxMem = /* @__PURE__ */ new WeakMap();
  function posterIdxOf(yp) {
    let idx = posterIdxMem.get(yp);
    if (!idx) {
      idx = { year: /* @__PURE__ */ new Map(), base: /* @__PURE__ */ new Map() };
      const later = (n, y) => {
        const old = idx.year.get(n);
        if (!old || y > old) idx.year.set(n, y);
      };
      const alias = [];
      for (const x of Object.keys(yp)) {
        const i = x.lastIndexOf("|"), y = x.slice(i + 1);
        if (i < 0 || !/^\d{4}$/.test(y)) continue;
        const n = x.slice(0, i), ck = communityKey(n);
        later(n, y);
        if (ck === n) continue;
        const bk = ck + "|" + y, old = idx.base.get(bk);
        idx.base.set(bk, old === void 0 || old === yp[x] ? yp[x] : "");
        alias.push([ck, y]);
      }
      const own = new Set(idx.year.keys());
      for (const [ck, y] of alias) if (!own.has(ck)) later(ck, y);
      posterIdxMem.set(yp, idx);
    }
    return idx;
  }
  var latestPosterYear = (yp, nt) => posterIdxOf(yp).year.get(nt) || "";
  var comboPoster = (title) => {
    const c = comboOf(title);
    return c && c[0].p ? "https://image.tmdb.org/t/p/w500" + c[0].p : "";
  };
  function posterLight(title, release) {
    if (isTv(title)) return tvThumbUrl(title);
    title = filmTitle(title);
    if (comboIs(title)) return Promise.resolve(comboPoster(title));
    if (!release) release = releaseOf(title) || void 0;
    const k = "|" + title + "|" + (release || "").slice(0, 4);
    const fin = posterFinalGet(title, release);
    if (fin) return Promise.resolve(fin);
    return posterLightMem[k] ||= (async () => {
      if (!release) release = await releaseGuess(title) || void 0;
      const ov = await posterOver(title, release);
      if (ov) return ov === "-" ? "" : ov;
      const nk = normTitle(title);
      const sure = await yearPosterOf(title, (release || "").slice(0, 4));
      if (sure && /^\/[\w.-]+$/.test(sure)) return yearPosterSeen[nk] = "https://image.tmdb.org/t/p/w342" + sure;
      const yyL = (release || "").slice(0, 4);
      const me = await metaOf(title, release);
      if (me && me.p && !/ytimg\.com/.test(me.p)) return normImageUrl(me.p);
      const oiP = officialIdents[communityKey(title)];
      if (oiP && oiP.p && TMDB_PATH.test(oiP.p)) return "https://image.tmdb.org/t/p/w342" + oiP.p;
      const fsL = await festStill(title);
      if (fsL) return fsL;
      if (adminKnown(title, release) || await yearBlank(title, release)) return me && me.p ? normImageUrl(me.p) : "";
      const cached = posterCached(nk, /^\d{4}$/.test(yyL) ? yyL : "", me && me.xa || 0);
      if (cached.url) return cached.url;
      const thumb = (me && me.p ? normImageUrl(me.p) : "") || cached.thumb;
      if (cached.freshL || cached.freshP) return thumb;
      const rerun = /修復|重映|重製|再映|經典|紀念|週年|[48]K/i.test(title);
      const year = rerun ? 0 : Number((release || "").slice(0, 4)) || 0;
      const quick = await posterLane(async () => {
        if (!year) return "";
        for (const t of searchTitles(title)) {
          try {
            const q = t.toLowerCase().replace(/[\\/?#%]/g, " ").trim();
            const r = await platform().fetchText(`https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(q)}.json`, { "User-Agent": UA });
            const d = JSON.parse(r.body).d || [];
            const x = d.find((v) => /^tt/.test(v.id) && (v.qid === "movie" || v.qid === "tvMovie" || v.qid === "video") && v.i?.imageUrl && (!year || !v.y || Math.abs(Number(v.y) - year) <= 1));
            const u = String(x?.i?.imageUrl || "");
            if (/^https:\/\/m\.media-amazon\.com\//.test(u)) return u.replace(/\._V1_.*?(\.\w+)$/, "._V1_UX300_$1");
          } catch (_) {
            return "";
          }
        }
        return "";
      });
      const poster = quick;
      posterRemember("l", nk, /^\d{4}$/.test(yyL) ? yyL : "", poster);
      return poster || thumb;
    })().then((u) => {
      if (!u) delete posterLightMem[k];
      posterFinalSet(title, release, u);
      return posterDone[k] = u;
    });
  }
  function moviePoster(title, slug, en, release, quick = false) {
    if (isTv(title)) return tvThumbUrl(title, 342);
    if (isAudio(title)) {
      title = filmTitle(title);
      slug = void 0;
    }
    if (comboIs(title)) return Promise.resolve(comboPoster(title));
    if (!release) release = releaseOf(title) || void 0;
    const fin = posterFinalGet(title, release);
    if (fin) return Promise.resolve(fin);
    const sure = yearPosterSeen[normTitle(title)];
    if (sure && !slug && !release && !posterOverNow[communityKey(title)]) return Promise.resolve(sure);
    const yy = release && /\d{4}/.test(release) ? release.slice(0, 4) : "";
    const k = (slug || "") + "|" + title + (yy ? "|" + yy : "");
    if (quick && k in posterOnly) return posterOnly[k];
    const mk = (quick ? "q:" : "") + k;
    let soft = false;
    return posterOnly[mk] ||= (async () => {
      if (!release) {
        const g = await releaseGuess(title);
        if (g) {
          soft = quick;
          return moviePoster(title, slug, en, g, quick);
        }
      }
      const ov = await posterOver(title, release);
      if (ov) return ov === "-" ? "" : ov;
      const nk = normTitle(title);
      if (yy) {
        const sv = await yearPosterOf(title, yy);
        if (sv && /^\/[\w.-]+$/.test(sv)) return "https://image.tmdb.org/t/p/w342" + sv;
      }
      const isThumb = (u) => /ytimg\.com/.test(u);
      const me = await metaOf(title, release);
      if (me && me.p && !isThumb(me.p)) return normImageUrl(me.p);
      const oiP = officialIdents[communityKey(title)];
      if (oiP && oiP.p && TMDB_PATH.test(oiP.p)) return "https://image.tmdb.org/t/p/w342" + oiP.p;
      const fsP = await festStill(title);
      if (fsP) return fsP;
      if (adminKnown(title, release) || await yearBlank(title, release)) return me && me.p ? normImageUrl(me.p) : "";
      const cached = posterCached(nk, yy, me && me.xa || 0);
      if (cached.url) return cached.url;
      if (me && me.p) return normImageUrl(me.p);
      if (cached.freshP) return cached.thumb;
      if (quick) {
        const found = await posterLane(async () => normImageUrl(await findPoster(title, slug, en, release, true).catch(() => "")));
        if (found) posterRemember("p", nk, yy, found);
        else {
          soft = true;
          delete posterOnly[mk];
        }
        return found || cached.thumb || "";
      }
      const poster = await posterLane(async () => {
        const found = normImageUrl(await findPoster(title, slug, en, release).catch(() => ""));
        if (found) return found;
        return normImageUrl((await movieExtras(title, slug, release).catch(() => null))?.poster || "");
      });
      posterRemember("p", nk, yy, poster);
      return poster;
    })().then((u) => {
      if (soft) return u;
      return posterDone[k] = posterFinalSet(title, release, u);
    });
  }
  async function serverPoster(title, release) {
    title = filmTitle(title);
    const ov = await posterOver(title, release);
    if (ov) return ov === "-" ? "" : ov;
    const yy = (release || "").slice(0, 4);
    if (/^\d{4}$/.test(yy)) {
      const sv = await yearPosterOf(title, yy);
      if (sv && /^\/[\w.-]+$/.test(sv)) return "https://image.tmdb.org/t/p/w342" + sv;
    }
    const me = await metaOf(title, release);
    if (me && me.p && !/ytimg\.com/.test(me.p)) return normImageUrl(me.p);
    const oi = officialIdents[communityKey(title)];
    if (oi && oi.p && TMDB_PATH.test(oi.p)) return "https://image.tmdb.org/t/p/w342" + oi.p;
    return await festStill(title) || (me && me.p ? normImageUrl(me.p) : "");
  }
  var serverMeta = (title, release) => metaOf(title, release);
  function posterTint(title) {
    let h = 0;
    for (const ch of normTitle(title)) h = (h * 31 + (ch.codePointAt(0) || 0)) % 9973;
    return h % 6;
  }
  var POSTER_TINTS = [
    ["#3b4a6b", "#1f2a44"],
    ["#6b3b4a", "#3d1f2a"],
    ["#2f5d50", "#16352d"],
    ["#5a4a2f", "#33290f"],
    ["#4a3b6b", "#281f44"],
    ["#3a3d42", "#1f2125"]
  ];
  function posterSrc(url) {
    url = normImageUrl(url);
    if (!url) return "";
    try {
      return platform().cachedImage(url) || url;
    } catch (_) {
      return url;
    }
  }
  var isLocalSrc = (src) => /^(data:|file:|\/)/.test(src);
  function cachePoster(url) {
    url = normImageUrl(url);
    if (!url) return;
    try {
      platform().cacheImage(url).catch(() => null);
    } catch (_) {
    }
  }
  var prefetched = /* @__PURE__ */ new Set();
  function prefetchPosters(items, max = 200, trailers = 0, ratings = 0) {
    const queue = [];
    items.slice(0, max).forEach((m, i) => {
      const k = (m.slug || "") + "|" + m.title;
      if (prefetched.has(k)) return;
      prefetched.add(k);
      queue.push({ title: m.title, slug: m.slug, en: m.en, trailer: i < trailers, ratings: i < ratings });
    });
    const run = async () => {
      for (let m = queue.shift(); m; m = queue.shift()) {
        try {
          await waitIdle();
          const u = await posterLight(m.title);
          if (u) await platform().cacheImage(u);
          if (m.trailer) {
            await waitIdle();
            await movieExtras(m.title, m.slug);
          }
          if (m.ratings) {
            await waitIdle();
            await movieRatings(m.title, m.en, m.slug);
          }
        } catch (_) {
        }
      }
    };
    for (let i = 0; i < 2; i++) run();
  }
  async function findExtras(title, slug, release) {
    const base = baseTitle(title);
    const out = {
      poster: "",
      trailer: `https://www.youtube.com/results?search_query=${encodeURIComponent(base + " 預告")}`,
      trailerName: ""
    };
    const posterJob = findPoster(title, slug, void 0, release).catch(() => "");
    const token = ((await loadSettings()).tmdbToken || "").trim();
    const tmdbJob = (async () => {
      if (!token) return null;
      const hit = await tmdbFind(title, token);
      if (!hit) return { err: "TMDB 找不到這部片" };
      const pickVideo = (list) => list.filter((v2) => v2.site === "YouTube" && v2.key).sort((a, b) => rankVideo(a) - rankVideo(b))[0];
      const rankVideo = (v2) => (v2.type === "Trailer" ? 0 : v2.type === "Teaser" ? 1 : 2) + (v2.official ? 0 : 0.5);
      const [zh, all] = await Promise.all([
        tmdb(`/movie/${hit.id}/videos?language=zh-TW`, token).catch(() => null),
        tmdb(`/movie/${hit.id}/videos`, token).catch(() => null)
      ]);
      const vz = pickVideo(zh?.results || []);
      const v = vz ? { ...vz, zh: true } : pickVideo(all?.results || []);
      return { poster: hit.p ? "https://image.tmdb.org/t/p/w500" + hit.p : "", v, err: v ? "" : "TMDB 沒有這部片的預告" };
    })().catch((e) => ({ err: "TMDB " + errText(e) }));
    const atErr = [];
    const atJob = posterJob.then(async (poster2) => {
      const id = (poster2.match(/\/photo\d*\/(f\w+)\//) || [])[1];
      if (!id) {
        atErr.push("開眼電影網沒有這部片的預告");
        return null;
      }
      const html = await atPage(id);
      const key = (html.match(/youtube\.com\/embed\/([A-Za-z0-9_-]{11})/) || [])[1];
      if (!key) {
        atErr.push("開眼電影網沒有這部片的預告");
        return null;
      }
      const name = await ytTitle(key);
      if (name && YT_NOT_TRAILER.test(name) && !YT_TRAILER.test(name)) {
        atErr.push("開眼電影網放的是花絮不是預告");
        return null;
      }
      return { key, name: "開眼電影網預告" };
    }).catch((e) => {
      atErr.push("開眼 " + errText(e));
      return null;
    });
    const [poster, t, at] = await Promise.all([posterJob, tmdbJob, atJob]);
    out.poster = normImageUrl(poster || (t && "poster" in t ? t.poster : "") || "");
    const tv = t && "v" in t ? t.v : null;
    let pick = tv && tv.zh ? tv : at || tv;
    if (!pick) {
      const k = normTitle(title), bk = normTitle(base);
      const en = (moviesCache || []).find((m) => normTitle(m.title) === k || normTitle(baseTitle(m.title)) === bk)?.en;
      const yt = await ytTrailer(title, en);
      if ("key" in yt) pick = yt;
      else atErr.push("YouTube " + yt.err);
    }
    if (pick) {
      out.trailer = `https://www.youtube.com/watch?v=${pick.key}`;
      out.trailerName = String(pick.name || "預告片");
      if (!out.poster) {
        out.poster = `https://i.ytimg.com/vi/${pick.key}/hqdefault.jpg`;
        out.posterKind = "thumb";
      }
    }
    if (!pick) out.err = [t?.err, ...atErr].filter(Boolean).join("；") || "找不到預告";
    return out;
  }
  async function ytSearch(query) {
    let r;
    try {
      r = await platform().fetchText(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=zh-TW&gl=TW`, {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
        "Accept-Language": "zh-TW,zh;q=0.9"
      });
    } catch (e) {
      return { list: [], err: "搜尋頁讀不到（" + errText(e) + "）" };
    }
    if (r.status < 200 || r.status >= 300) return { list: [], err: "搜尋頁回應 " + r.status };
    const list = [];
    for (const m of r.body.matchAll(/"videoRenderer":\{"videoId":"([A-Za-z0-9_-]{11})"([\s\S]{0,4000}?)"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/g)) {
      let name = m[3];
      try {
        name = JSON.parse('"' + name + '"');
      } catch (_) {
      }
      list.push({ key: m[1], name });
      if (list.length >= 20) break;
    }
    if (!list.length) return { list, err: /consent\.youtube|consent\.google/.test(r.body) ? "搜尋頁要求同意 Cookie" : "搜尋沒有結果" };
    return { list };
  }
  var YT_TRAILER = /預告|trailer|teaser|予告|\bPV\b/i;
  var YT_RELEASE = /上映|大銀幕|戲院|獻映|登場/;
  var YT_NOT_TRAILER = /影評|解析|解說|劇透|不知道的事|冷知識|認識|盤點|看點|必看|reaction|反應|新聞|心得|懶人包|彩蛋|訪談|專訪|幕後|花絮|主題曲|片尾曲|\bOST\b|\bMV\b|\bAMV\b|直播|重溫|回顧|非官方|貓咪版|惡搞|同人|二創|自製|翻拍|parody|fan.?made|unofficial/i;
  var YT_NOT_TW = /香港|澳門|港版|粵語|廣東話|\bHK\b|马来西亚|馬來西亞|新加坡/i;
  var YT_NOT_FILM = /第\s*\d+\s*[集話]|\bEP\s*\.?\s*\d+|追劇|桌遊|手遊|Nintendo|PlayStation|\bPS[45]\b|\bXbox\b|\bSteam\b|Ubisoft|上市預告|LINE TV|\bDrama\b|古裝劇|預告配樂|歌詞/i;
  var YT_GENERIC = /預告|電影|上映|正式|官方|影展|金馬|首映|台灣|台版|中文|國語|日語|字幕|重映|修復|紀錄片|HD|4K/i;
  var SEQUEL = /^\s*(?:(?:[2-9]|1\d)(?![\d.:/\-~～%])(?!\s*(?:月|日|號|年|秒|分|週|周|天|支|部|位|間|億|萬|大|度|D\b|K\b))|(?:II|III|TWO|THREE)(?![A-Za-z])|第\s*[二三四五六七八九]\s*[集部])/i;
  function trailerOther(name, title) {
    const flat = (t) => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const want = flat(baseTitle(title));
    if (!want) return false;
    if (YT_NOT_FILM.test(name) && !YT_NOT_FILM.test(title)) return true;
    const raw = name.normalize("NFKC"), pos = [];
    let text = "";
    for (let i = 0; i < raw.length; i++) for (const c of flat(raw[i])) {
      text += c;
      pos.push(i);
    }
    const hits = [];
    for (let i = text.indexOf(want); i >= 0; i = text.indexOf(want, i + 1)) hits.push({ a: pos[i], b: pos[i + want.length - 1] + 1 });
    if (!hits.length) return false;
    const quoted = Array.from(raw.matchAll(/[《【『「]([^》】』」]{2,40})[》】』」]/g)).map((m) => ({ a: m.index, b: m.index + m[0].length, t: m[1] }));
    const others = quoted.filter((q) => !flat(q.t).includes(want) && !want.includes(flat(q.t)) && !YT_GENERIC.test(q.t));
    const short = /^[一-鿿]{1,3}$/.test(want);
    return hits.every((h) => {
      if (SEQUEL.test(raw.slice(h.b))) return true;
      const box = quoted.find((q) => (raw[q.a] === "《" || raw[q.a] === "【") && h.a > q.a && h.b < q.b);
      const after = raw.slice(h.b).replace(/^[\s》】』」]+/, ""), before = raw.slice(0, h.a).replace(/[\s《【『「#]+$/, "");
      const credit = /^(?:的)?(?:金獎|名)?(?:導演(?!版|剪輯|加長)|編劇|監製|製作團隊|團隊|原班|主創)/.test(after) || /(?:繼|媲美|超越|宛如|不輸)$/.test(before);
      if (credit && (others.length || /新作|力作|最新作品/.test(after))) return true;
      if (!box && others.some((q) => raw[q.a] === "《")) return true;
      if (!box && others.length && after[0] === "的") return true;
      const tail = short && !box ? (raw.slice(h.b).match(/^[一-鿿]+/) || [""])[0] : "";
      if (tail && tail.search(YT_GENERIC) !== 0 && !/^(?:精彩|首波|首支|前導|最新|終極|版)/.test(tail)) return true;
      if (short && box && /^[一-鿿]/.test(raw.slice(h.b, box.b)) && !YT_GENERIC.test(raw.slice(h.b, box.b))) return true;
      if (short && /^[者們]/.test(raw.slice(h.b))) return true;
      return short && /[一-鿿]$/.test(raw.slice(0, h.a)) && !/(?:電影|動畫|紀錄片|劇場版|作品|鉅作|預告|版)$/.test(raw.slice(0, h.a));
    });
  }
  function ytScore(name, title, en) {
    const base = baseTitle(title);
    const n = normTitle(name);
    const parts = base.split(/[\s:：·・\-–—_＿／/]+/).map(normTitle).filter((x) => x && !/^(?:劇場版|電影版|動畫電影|themovie|movie)$/.test(x));
    const zh = parts.length > 0 && parts.every((x) => n.includes(x));
    const e = en ? normEn(en) : "";
    const enHit = e.length >= 4 && normEn(name).includes(e);
    if (!zh && !enHit) return 0;
    if (trailerOther(name, title)) return 0;
    const years = (name.match(/(?:19|20)\d{2}(?!\d)/g) || []).map(Number);
    const thisYear = Number(todayTPE().slice(0, 4));
    if (!isReissue(title) && years.length && !years.some((y) => Math.abs(y - thisYear) <= 1)) return 0;
    const trailer = YT_TRAILER.test(name);
    if (YT_NOT_TRAILER.test(name)) return 0;
    if (!trailer && !(zh && YT_RELEASE.test(name))) return zh ? 1 : 0;
    let sc = zh ? trailer ? 100 : 70 : 50;
    if (YT_NOT_TW.test(name)) sc -= 30;
    if (/台灣|臺灣|全台|在台|台版/.test(name)) sc += 20;
    if (!zh && /[一-鿿]/.test(name)) sc += 5;
    if (/正式|官方|official/i.test(name)) sc += 3;
    return sc;
  }
  async function ytTitle(key) {
    try {
      const r = await platform().fetchText(`https://www.youtube.com/oembed?url=${encodeURIComponent("https://www.youtube.com/watch?v=" + key)}&format=json`, { accept: "application/json" });
      return r.status === 200 ? String(JSON.parse(r.body).title || "") : "";
    } catch (_) {
      return "";
    }
  }
  async function ytTrailer(title, en) {
    const base = baseTitle(title);
    const plain = base.replace(/[:：·・\-–—_＿／/!！?？「」『』《》〈〉()（）\[\]【】]+/g, " ").replace(/\s+/g, " ").trim();
    let best = null;
    let err = "";
    for (const q of [`${plain} 預告`, `${plain} 電影 中文預告`]) {
      let r = await ytSearch(q);
      if (!r.list.length && r.err === "搜尋沒有結果") r = await ytSearch(q);
      if (r.err) err = r.err;
      r.list.forEach((v, i) => {
        const sc = ytScore(v.name, title, en) * 100 - i;
        if (sc >= 70 * 100 - 50 && (!best || sc > best.sc)) best = { ...v, sc };
      });
      if (best) break;
    }
    const b = best;
    return b ? { key: b.key, name: b.name } : { err: err || "搜尋結果裡沒有確定是這部片預告的影片" };
  }
  async function fillRuntimes(movies) {
    if (!movies.some((m) => !m.runtime)) return movies;
    const meta = await loadMeta().catch(() => null);
    if (meta) for (const m of movies) {
      if (m.runtime) continue;
      const e = meta.movies[normTitle(m.title)] || meta.movies[normTitle(baseTitle(m.title))];
      if (e && e.rt) {
        m.runtime = e.rt;
        m.runtimeFrom = e.rf || "開眼電影網";
      }
    }
    const todo = movies.filter((m) => !m.runtime);
    if (!todo.length) return movies;
    const token = ((await loadSettings()).tmdbToken || "").trim();
    if (!token) return movies;
    const queue = todo.slice();
    await Promise.all(
      Array.from({ length: Math.min(4, queue.length) }, async () => {
        for (let m = queue.shift(); m; m = queue.shift()) {
          try {
            const r = await tmdbRuntime(m.title, token) || (m.en ? await tmdbRuntime(String(m.en), token) : 0);
            if (r) {
              m.runtime = r;
              m.runtimeFrom = "TMDB";
            }
          } catch (_) {
          }
        }
      })
    );
    return movies;
  }
  async function tmdbTest(token) {
    const d = await tmdb(`/movie/244786?language=zh-TW`, token.trim());
    return `${d.title}：${d.runtime} 分鐘`;
  }
  var moviesCache = null;
  var altSlugs = {};
  var chainAlts = {};
  var plainTitles = {};
  var eventWordOf = (title) => {
    const t = String(title || "");
    if (stripEventWords(t) === t) return "";
    return (t.match(new RegExp(EVENT_NAME)) || t.match(new RegExp(EVENT_EVE)) || [""])[0];
  };
  var showWords = [];
  var labelEvent = (label) => {
    for (const w of showWords) if (label === w || label.startsWith(w + " ")) return [w, label.slice(w.length).trim()];
    return labelEventRaw(label);
  };
  var labelEventRaw = (label) => {
    const m = String(label || "").match(new RegExp("[【\\[(（]?(" + EVENT_NAME + "|" + EVENT_DAY + ")[】\\])）]?"));
    if (!m) return ["", label];
    return [m[1], (label.slice(0, m.index) + " " + label.slice(m.index + m[0].length)).replace(/\s+/g, " ").trim()];
  };
  var dayHasEvent = (day) => day.cinemas.some((c) => showMark(c.id, day.date, day.title, c.versions, !!c.full).some((v) => !!labelEvent(v.label)[0]));
  var SHOW_KINDS = [
    // 代號跟 worker/index.js 的 SHOW_KINDS 一樣（那邊另外有 no = 不是特別場）
    { id: "poster", label: "海報場" },
    { id: "gift", label: "特典場" },
    { id: "special", label: "特別場" },
    { id: "fan", label: "粉絲場" },
    { id: "cheer", label: "應援場" },
    { id: "pre", label: "搶先場" },
    { id: "word", label: "口碑場" }
  ];
  function showKindOf(text) {
    const t = String(text || "").normalize("NFKC").replace(/\s+/g, ""), has = SHOW_KINDS.find((x) => x.label === t);
    return has ? has.id : /^[\u4e00-\u9fffA-Za-z0-9]{2,10}$/.test(t) ? "t:" + t : "";
  }
  var showKindName = (e) => e.startsWith("t:") ? showKindOf(e.slice(2)).slice(2) : (SHOW_KINDS.find((x) => x.id === e) || { label: "" }).label;
  var showNow = {};
  var okShowEv = (a) => Array.isArray(a) ? a.filter((x) => x && ["c", "d", "t", "k", "l", "e"].every((f) => typeof x[f] === "string")) : [];
  function showSeed(list) {
    showNow = {};
    for (const x of list) (showNow[`${x.c}|${x.d}`] ||= []).push(x);
    showWords = Array.from(new Set(list.filter((x) => x.e.startsWith("t:")).map((x) => showKindName(x.e)).filter(Boolean)));
  }
  var showLabel = (label, raw = false) => {
    const l = (raw ? labelEventRaw : labelEvent)(zhLabel(label))[1].replace(/\s+/g, "").toUpperCase();
    return l === "一般場" ? "" : l;
  };
  var showTt = (title) => {
    if (isMono(title)) return "";
    const e = metaLast && (metaLast.movies[normTitle(title)] || metaLast.movies[normTitle(baseTitle(title))]);
    return fidKnown(title) || e && e.im && e.im.id || "";
  };
  function showId(c, d, title, label, t, cn) {
    const i = showTt(title);
    return { c, d, t, k: sameMovieKey(title), l: showLabel(label), ...i ? { i } : {}, title, cn };
  }
  function showSpot(x, versions, whole = true) {
    const at = versions.map((v, i) => v.times.indexOf(x.t) >= 0 ? i : -1).filter((i) => i >= 0);
    const same = at.filter((i) => showLabel(versions[i].label) === x.l || showLabel(versions[i].label, true) === x.l);
    return same.length === 1 ? same[0] : same.length === 0 && at.length === 1 && whole ? at[0] : -1;
  }
  function showNowIn(list, movies) {
    const x0 = list[0], rows = movies.filter((m) => sameMovieKey(m.title) === x0.k || !!x0.i && showTt(m.title) === x0.i);
    const forms = rows.map((m) => {
      const ev = eventLabels(m.title, m.versions);
      return [formatLabels(m.title, ev), ev].map((v) => showMark(x0.c, x0.d, m.title, v));
    });
    return list.map((x) => {
      const hit = forms.map((f) => {
        for (const v of f) {
          const i = showSpot(x, v);
          if (i >= 0) return v[i].label;
        }
        return "";
      }).filter(Boolean);
      if (hit.length && hit.every((l) => labelEvent(l)[0] === labelEvent(hit[0])[0])) return { label: hit[0] };
      return { why: forms.some((f) => f[0].some((v) => v.times.indexOf(x.t) >= 0)) ? "many" : "gone" };
    });
  }
  async function showNowOf(list) {
    const x0 = list[0], c = (await loadCinemas().catch(() => EXTRA)).find((c2) => c2.id === x0.c);
    if (!c) throw new Error("no cinema");
    const [r] = await Promise.all([moviesOfRaw(c, x0.d), loadOverAll().catch(() => null)]);
    if (!r.movies.length) throw new Error("no movies");
    return { now: showNowIn(list, zhMovies(r.movies)), url: r.sourceUrl || c.url };
  }
  function showMark(c, d, title, versions, whole = true) {
    const day = showNow[`${c}|${d}`];
    if (!day) return versions;
    const k = sameMovieKey(title), tt = showTt(title);
    const list = day.filter((x) => x.k === k || !!x.i && x.i === tt);
    if (!list.length) return versions;
    const to = {};
    for (const x of list) {
      const hit = showSpot(x, versions, whole);
      if (hit >= 0) to[`${hit}|${x.t}`] = x.e;
    }
    const out = [];
    versions.forEach((v, i) => {
      if (!v.times.some((t) => to[`${i}|${t}`])) {
        out.push(v);
        return;
      }
      const [was, rest0] = labelEvent(v.label), rest = rest0 === "一般場" ? "" : rest0;
      const mine = {};
      for (const t of v.times) {
        const e = to[`${i}|${t}`], word = !e ? was : e === "no" ? "" : showKindName(e) || was;
        const label = word === was ? v.label : word ? rest ? `${word} ${rest}` : word : rest || "一般場";
        if (!mine[label]) {
          mine[label] = { ...v, label, times: [] };
          out.push(mine[label]);
        }
        mine[label].times.push(t);
      }
    });
    const one = [];
    for (const v of out) {
      const o = one.findIndex((x) => x.label === v.label);
      if (o < 0) one.push(v);
      else one[o] = { ...one[o], times: Array.from(/* @__PURE__ */ new Set([...one[o].times, ...v.times])).sort() };
    }
    return one;
  }
  async function reportShows(s, e, x) {
    const r = await sendText(`${COMMUNITY_API}/v2/show-report`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ d: deviceId(), s, e, x }) });
    if (r.status === 429) throw new Error("今天回報得有點多，請稍後再試");
    if (r.status === 422) throw new Error("補充說明不能放網址或聯絡方式");
    if (r.status !== 200) throw new Error("回報沒有送出，請稍後再試");
  }
  function noteShows(list, e) {
    const prev = genreOverMem ? genreOverMem.job : loadOverAll();
    const id = (x) => [x.c, x.d, x.t, x.k, x.l].join("|"), gone = new Set(list.map(id));
    const job = prev.then((o) => {
      const n = { ...o, ev: [...o.ev.filter((x) => !gone.has(id(x))), ...e ? list.map((x) => ({ ...x, e })) : []] };
      try {
        cacheSet("genre-over.json", JSON.stringify({ at: Date.now(), ...n }));
      } catch (_) {
      }
      showSeed(n.ev);
      return n;
    });
    genreOverMem = { at: Date.now(), job };
    return job;
  }
  var eventLabels = (title, versions) => {
    const w = eventWordOf(title);
    return w ? versions.map((v) => ({ ...v, label: !v.label || v.label === "一般場" ? w : v.label.indexOf(w) >= 0 ? v.label : `${w} ${v.label}` })) : versions;
  };
  var FORMAT_WORD = "(?:REAL\\s*D(?:\\s*3D)?|INFINITY\\s*VISION|IV|LUXE|MX4D|4DX|SCREEN\\s*X|IMAX|DOLBY(?:\\s*(?:CINEMA|ATMOS|VISION))*|ATMOS|TITAN|D-?BOX|ULTRA|LASER|[23]D|數位|巨幕|末日模式)(?:版|廳)?";
  var EGG = "彩蛋版?";
  var FORMAT_IN = "[(（\\[【『]\\s*(?:" + FORMAT_WORD + "|" + EGG + ")(?:[\\s\\-－&＆+＋、,，/／]*(?:" + FORMAT_WORD + "|" + EGG + "))*\\s*[)）\\]】』]";
  var FORMAT_PAREN = new RegExp("\\s*" + FORMAT_IN + "\\s*$", "i");
  var FORMAT_HEAD = new RegExp("^\\s*" + FORMAT_IN + "\\s*", "i");
  var FORMAT_BARE = /[\s_＿\-－]*(?:(?:REAL\s*D\s*)?3D|2D|IMAX|4DX|MX4D|SCREEN\s*X|INFINITY\s*VISION)(?:版)?\s*$/i;
  var FORMAT_LIST = new RegExp("\\s+" + FORMAT_WORD + "(?:\\s*[/／]\\s*" + FORMAT_WORD + ")+\\s*$", "i");
  var EGG_BARE = /[\s_＿\-－]*彩蛋版\s*$/;
  var stripFormatWords = memoStr(stripFormatRaw);
  function stripFormatRaw(title) {
    let t = String(title || "");
    for (let i = 0; i < 4; i++) {
      const b = t;
      t = t.replace(FORMAT_HEAD, "").replace(FORMAT_PAREN, "").replace(EGG_BARE, "").replace(FORMAT_LIST, "").replace(FORMAT_BARE, "");
      if (t === b) break;
    }
    t = t.trim();
    return Array.from(t).length >= 2 ? t : String(title || "");
  }
  var hallTitle = (title) => {
    const t = stripFormatWords(title);
    return t !== title && /彩蛋/.test(title) && !/彩蛋/.test(t) ? `${t} 彩蛋版` : t;
  };
  var formatLabels = (title, versions) => {
    if (stripFormatWords(title) !== title && /末日模式/.test(title)) versions = versions.map((v) => /末日模式/.test(v.label) ? v : { ...v, label: !v.label || v.label === "一般場" ? "末日模式" : `${hallOf(v.label)} 末日模式 ${v.label.slice(hallOf(v.label).length).trim()}`.trim() });
    if (stripFormatWords(title) === title || !/INFINITY\s*VISION|[(（\[【]\s*IV(?![A-Z])/i.test(title)) return versions;
    return versions.map((v) => /INFINITY\s*VISION|(?:^|[^A-Z])IV(?![A-Z])/i.test(v.label) ? v : { ...v, label: !v.label || v.label === "一般場" ? "INFINITY VISION" : `INFINITY VISION ${v.label}` });
  };
  var sameMovieKey = memoStr((title) => sameKeyOf(String(title || "").replace(/[０-９Ａ-Ｚａ-ｚ]/g, (c) => c.normalize("NFKC"))));
  var sameKeyOf = (title) => normTitle(stripFormatWords(baseTitle(stripFormatWords(stripEventWords(title)))) || baseTitle(title)).replace(/祕/g, "秘").replace(/臺/g, "台");
  function mergeSameMovies(list, idOf) {
    const groups = [];
    const byId = {};
    const byKey = {};
    aliasSeed();
    const byCk = {};
    for (const m of list) byCk[communityKey(m.title)] ||= m;
    const fwTo = (m) => {
      const t = fwNow[communityKey(m.title)];
      return t && byCk[t] && byCk[t] !== m && !fwNow[t] && byCk[t] || null;
    };
    for (const m of list) {
      const to = fwTo(m);
      const k = sameMovieKey((to || m).title);
      const id = idOf ? idOf(m) : "";
      const g = !to && id && byId[id] || (byKey[k] ||= []).find((x) => to ? x.indexOf(to) >= 0 : x.every((o) => !!fwTo(o) || !o.runtime || !m.runtime || Math.abs(o.runtime - m.runtime) <= 5));
      if (g) {
        g.push(m);
        if ((byKey[k] ||= []).indexOf(g) < 0) byKey[k].push(g);
      } else {
        const fresh = [m];
        (byKey[k] ||= []).push(fresh);
        groups.push(fresh);
      }
      if (id && !byId[id]) byId[id] = g || groups[groups.length - 1];
    }
    return groups.map((g) => {
      if (g.length === 1) return g[0];
      const plain = (m) => normTitle(m.title) === normTitle(baseTitle(m.title)) ? 0 : 1;
      const event = (m) => stripEventWords(m.title) === m.title ? 0 : 1;
      const format = (m) => stripFormatWords(m.title) === m.title ? 0 : 1;
      const main = g.slice().sort((a, b) => (fwTo(a) ? 1 : 0) - (fwTo(b) ? 1 : 0) || event(a) - event(b) || format(a) - format(b) || plain(a) - plain(b) || b.cinemaCount - a.cinemaCount)[0];
      const others = g.filter((m) => m !== main);
      const pick = (key) => main[key] || (others.find((o) => o[key]) || main)[key];
      const now = g.filter((m) => !m.comingSoon);
      altSlugs[main.slug] = others.map((m) => m.slug);
      return {
        ...main,
        en: pick("en"),
        rating: pick("rating"),
        runtime: pick("runtime"),
        release: g.map((m) => m.release || "").filter(Boolean).sort()[0] || void 0,
        score: pick("score"),
        tomato: main.tomato ?? others.find((o) => o.tomato !== void 0)?.tomato,
        popcorn: main.popcorn ?? others.find((o) => o.popcorn !== void 0)?.popcorn,
        cinemaCount: g.reduce((n, m) => n + (m.cinemaCount || 0), 0),
        comingSoon: !now.length,
        noShowToday: now.length ? now.every((m) => !!m.noShowToday) : false,
        alts: others.map((m) => m.slug)
      };
    });
  }
  var countsHadNear = false;
  function twListOf(data, id, day, nextIn) {
    const list = ((data.days[id] || {})[day] || { movies: [] }).movies || [];
    if (!twOwnDay(id)) return list;
    const nd = addDays(day, 1), next = (data.days[id] || {})[nd] || nextIn && (nextIn.days[id] || {})[nd];
    return joinDays(pickLate(list, false), pickLate(next && next.movies || [], true));
  }
  async function todayCinemaCounts(list, chain, today = todayTPE(), left = false, had, again = false) {
    const has = (m) => !left || (m.versions || []).some((v) => v.times.some((t) => !showOver(today, t)));
    const [near, off, at] = await Promise.race([
      Promise.all([
        loadTwData(false).catch(() => null),
        servedOfficial().catch(() => null),
        loadAtData().catch(() => null)
      ]),
      delay(again ? 2e4 : 2500).then(() => [null, null, null])
    ]);
    if (had) had.near = !!near;
    const nearD = near || servedStale("tw-near"), offD = off || servedStale("official"), atD = at || servedStale("at-data");
    if (!nearD && !offD && !atD) return null;
    splitDays(nearD);
    splitDays(atD);
    if (!left) countsHadNear = !!nearD && Object.keys(nearD.days || {}).length >= 60;
    const bySlug = {};
    for (const m of list) for (const t of [m.title, m.slug.replace(CHAIN_SLUG, ""), ...m.alts || [], ...chainAlts[m.slug] || []]) {
      bySlug[normTitle(t)] = m.slug;
      bySlug[communityKey(t)] = m.slug;
      bySlug[plainTitle(t)] = m.slug;
    }
    const sets = {};
    const extras = {};
    const offs = {};
    const add = (title, cinema, extra2 = false, off2 = false) => {
      const slug = bySlug[normTitle(title)] || bySlug[communityKey(title)] || bySlug[plainTitle(title)];
      if (slug) {
        (sets[slug] ||= {})[cinema] = 1;
        if (extra2) (extras[slug] ||= {})[cinema] = 1;
        if (off2) (offs[slug] ||= {})[cinema] = 1;
      }
    };
    if (nearD) for (const id of Object.keys(nearD.days)) {
      const sk = skFilmsIn(atD, id, today);
      const off2 = OFFICIAL_FIRST.test(id) && chain && ((chain[id]?.schedules || {})[today] || []).length ? chain[id].schedules[today].map((m) => plainTitle(m.title)) : null;
      for (const m of twListOf(nearD, id, today)) if (m.versions && m.versions.length && (!sk || skKeeps(sk, m.title)) && (!off2 || off2.indexOf(plainTitle(m.title)) >= 0)) {
        if (has(m)) add(m.title, id);
      }
    }
    if (chain) for (const id of Object.keys(chain)) for (const m of (chain[id].schedules || {})[today] || []) {
      if (!has(m)) continue;
      const slug = bySlug[normTitle(m.title)] || bySlug[communityKey(m.title)] || bySlug[plainTitle(m.title)];
      add(m.title, id, !!slug && !!nearD && !!nearD.days[id] && !(sets[slug] && sets[slug][id]));
    }
    if (offD) for (const id of Object.keys(offD.cinemas)) for (const m of (offD.cinemas[id].schedules || {})[today] || []) {
      if (!has(m)) continue;
      const rec = offD.ident && offD.ident[`${m.title}|${m.runtime || 0}`];
      const tw = rec && rec.t ? void 0 : findListedMovie(list, m.title, m.runtime || 0);
      for (const x of splitMono([{ ...m, title: rec && rec.t ? rec.t : tw ? tw.title : m.title }])) add(x.title, id, true, true);
    }
    if (atD && atD.days) {
      const atOnly = {};
      for (const c of await loadCinemas().catch(() => [])) if (c.source === "at") atOnly[c.id] = 1;
      for (const id of Object.keys(atD.days)) if (atOnly["at-" + id]) for (const m of (atD.days[id][today] || { movies: [] }).movies || []) {
        if (has(m)) add(m.title, "at-" + id, true, true);
      }
    }
    const out = {};
    for (const slug of Object.keys(sets)) out[slug] = { all: Object.keys(sets[slug]).length, extra: Object.keys(extras[slug] || {}).length, off: Object.keys(offs[slug] || {}).length };
    return out;
  }
  async function cinemasLeft() {
    const list = await loadMovies().catch(() => []);
    if (!list.length) return null;
    const chain = await chainAll().catch(() => null), night = lastNight();
    const got = await Promise.all([todayTPE(), ...night ? [night] : []].map((d) => todayCinemaCounts(list, chain, d, true).catch(() => null)));
    if (!got[0]) return null;
    const out = {};
    for (const g of got) for (const k of Object.keys(g || {})) out[k] = Math.max(out[k] || 0, g[k].all);
    return out;
  }
  var showtimesAt = Date.now();
  var showtimesDay = "";
  function expireShowtimes(maxAge = 20 * 6e4) {
    const day = todayTPE();
    if (!showtimesDay) showtimesDay = day;
    if (Date.now() - showtimesAt < maxAge && day === showtimesDay) return false;
    showtimesAt = Date.now();
    showtimesDay = day;
    moviesCache = null;
    for (const c of [twDayCache, atDayCache, multiCache, movieDayCache, mergedDayCache, chainDayCache, servedMem, offForMem]) for (const k of Object.keys(c)) delete c[k];
    atDataMem = null;
    extraSchedMem = null;
    filmIxMem = null;
    return true;
  }
  function noteCinemaCount(slug, n) {
    const m = (moviesCache || []).find((x) => x.slug === slug);
    if (m && n > 0 && !m.comingSoon) m.cinemaCount = n;
  }
  async function loadMovies() {
    expireShowtimes();
    if (!moviesCache) await buildMovies();
    if (moviesPart()) lateAsked = true;
    return moviesCache;
  }
  async function buildMovies(again = false) {
    {
      const had = { meta: false, chain: false, near: false };
      await Promise.race([loadOverAll().catch(() => null), delay(1500)]);
      const served = await loadTwMovies().catch(() => null);
      if (metaOn && served && served.list.length && netQuick("tw-movies.json")) {
        void loadMeta(true).catch(() => null);
        void servedShowtimes(true).catch(() => null);
        void servedOfficial(true).catch(() => null);
        void loadTwData(false, true).catch(() => null);
      }
      const raw = served && served.list.length ? JSON.parse(JSON.stringify(served.list)) : await twMoviesRaw();
      if (served && served.heads) {
        const day0 = todayTPE();
        for (let i = raw.length - 1; i >= 0; i--) {
          const h = served.heads[raw[i].slug];
          if (h && Array.isArray(h.dates) && h.dates.length && h.dates.every((x) => x < day0 && x !== lastNight())) raw.splice(i, 1);
        }
      }
      const list = await fillRuntimes(raw);
      const meta = await loadMeta().catch(() => null);
      const today = todayTPE();
      for (const m of list) {
        const e = meta && (meta.movies[normTitle(m.title)] || meta.movies[normTitle(baseTitle(m.title))]);
        if (e?.rd) m.release = e.rd;
        if (e?.en && !m.en) m.en = e.en;
        if (e?.r?.imdb?.score) {
          m.score = e.r.imdb.score;
          m.scoreFew = (e.r.imdb.votes || 0) < IMDB_FEW;
        }
        if (e?.r?.tomato && typeof e.r.tomato.score === "number") {
          m.tomato = e.r.tomato.score;
          m.tomatoCert = !!e.r.tomato.certified;
        }
        if (e?.r?.popcorn && typeof e.r.popcorn.score === "number") {
          m.popcorn = e.r.popcorn.score;
          m.popcornCert = !!e.r.popcorn.certified;
        }
        if (m.comingSoon && m.release && m.release <= today) {
          m.comingSoon = false;
          m.noShowToday = true;
        }
      }
      const merged = mergeSameMovies(list, (m) => {
        const e = meta && (meta.movies[normTitle(m.title)] || meta.movies[normTitle(baseTitle(m.title))]);
        return !comboIs(m.title) && !isMono(m.title) && !isAudio(m.title) && e && e.im && e.im.id || "";
      });
      const chain = await (again ? chainAll() : Promise.race([chainAll(), delay(1500).then(() => null)])).catch(() => null);
      if (chain) {
        const known = {};
        for (const m of merged) for (const t of [m.title, m.slug, ...m.alts || []]) {
          known[normTitle(t)] = true;
          known[looseTitle(t)] = true;
          known[plainTitle(t)] = true;
        }
        const names = {};
        for (const c of await loadCinemas().catch(() => [])) names[c.id] = c.name;
        const extraIds = {};
        for (const id of Object.keys(await extraSchedules().catch(() => ({})))) extraIds[id] = true;
        for (const id of Object.keys(chain)) if (id.indexOf("at-") === 0) extraIds[id] = true;
        const metaOf2 = (t) => meta && (meta.movies[normTitle(t)] || meta.movies[normTitle(baseTitle(t))]);
        const byId = {}, byCk = {};
        const bySame = {};
        const idOf = (t) => isMono(t) || isAudio(t) ? "" : metaOf2(t)?.im?.id || "";
        const note = (x) => {
          const id = idOf(x.title);
          if (id && !byId[id]) byId[id] = x;
          byCk[communityKey(x.title)] ||= x;
          bySame[sameMovieKey(x.title)] ||= x;
        };
        merged.forEach(note);
        const nameSame = (m) => {
          const x = bySame[sameMovieKey(m.title)];
          if (!x || comboLike(m.title) || comboLike(x.title) || dayNo(m.title) !== dayNo(x.title) || x.runtime && m.runtime && Math.abs(x.runtime - m.runtime) > 5) return null;
          const a = idOf(x.title), b = idOf(m.title);
          return a && b && a !== b ? null : x;
        };
        const onlyOf = (at) => at.length === 1 && names[at[0]] ? `僅${names[at[0]].replace(/（.*）$/, "")}` : `僅 ${at.length} 間戲院`;
        const decor = (t) => (stripEventWords(t) !== t ? 4 : 0) + (stripFormatWords(t) !== t ? 2 : 0) + (normTitle(baseTitle(t)) !== normTitle(t) ? 1 : 0);
        for (const m of chainOnlyMovies(chain, known, today).sort((a, b) => decor(a.title) - decor(b.title))) {
          const e = metaOf2(m.title);
          const same = !isMono(m.title) && !isAudio(m.title) && e?.im?.id && byId[e.im.id] || byCk[fwNow[communityKey(m.title)] || ""] || nameSame(m);
          if (same) {
            const alts = chainAlts[same.slug] ||= [];
            for (const t of [m.title, ...m.alts || []]) if (alts.indexOf(t) < 0) alts.push(t);
            if (stripEventWords(same.title) !== same.title && stripEventWords(m.title) === m.title && sameMovieKey(m.title) === sameMovieKey(same.title)) same.title = plainTitles[same.slug] = stripEventWords(same.title);
            if (same.onlyAt) {
              same.onlyAt = Array.from(/* @__PURE__ */ new Set([...same.onlyAt, ...m.onlyAt || []]));
              if (same.only) same.only = onlyOf(same.onlyAt);
              if (m.next && (!same.next || m.next < same.next)) same.next = m.next;
            }
            if (same.comingSoon) same.cinemaCount = Math.max(same.cinemaCount || 0, m.cinemaCount || 0);
            if (m.next && m.next <= today) {
              same.comingSoon = false;
              same.noShowToday = false;
            }
            continue;
          }
          if (e?.rd && !m.release) m.release = e.rd;
          if (e?.en && !m.en) m.en = e.en;
          const at = m.onlyAt || [];
          if (at.length && at.every((id) => extraIds[id])) {
            m.only = onlyOf(at);
            const presale = !!m.release && m.release.slice(0, 10) > today && !!m.next && m.next >= m.release.slice(0, 10);
            if (!presale) {
              m.noShowToday = !!m.comingSoon;
              m.comingSoon = false;
            }
          }
          if (isAudio(m.title)) {
            const o = merged.find((x) => communityKey(x.title) === communityKey(filmTitle(m.title)));
            if (o) {
              m.en ||= o.en;
              m.rating ||= o.rating;
              m.release ||= o.release;
            }
          }
          if (m.alts) {
            const alts = chainAlts[m.slug] ||= [];
            for (const t of m.alts) if (alts.indexOf(t) < 0) alts.push(t);
          }
          merged.push(m);
          note(m);
        }
      }
      const counts = await todayCinemaCounts(merged, chain, todayTPE(), false, had, again).catch(() => null);
      had.meta = !!meta;
      had.chain = !!chain && chainFull.has(chain);
      const twCount = (m) => {
        const alts = altSlugs[m.slug] || [];
        return alts.length ? Math.max(0, ...[m.slug, ...alts].map((sl) => (list.find((x) => x.slug === sl) || { cinemaCount: 0 }).cinemaCount || 0)) : m.cinemaCount || 0;
      };
      if (counts) {
        for (const m of merged) if (!m.comingSoon && counts[m.slug]) m.cinemaCount = countsHadNear ? counts[m.slug].all : Math.max(counts[m.slug].all, twCount(m) + ((altSlugs[m.slug] || []).length ? 0 : counts[m.slug].extra));
      }
      if (counts) {
        for (const m of merged) if (m.noShowToday && !m.comingSoon && counts[m.slug] && counts[m.slug].all > 0) m.noShowToday = false;
      }
      const later = [];
      if (counts) {
        for (const m of merged) if (!m.comingSoon && (altSlugs[m.slug] || []).length) {
          later.push(() => movieDay(m.slug, void 0).then(async (d) => {
            if (d.date !== today) return;
            const ids = new Set(d.cinemas.map((x) => x.id));
            const off = await officialCinemasFor(d.title || m.title, [today]).catch(() => ({}));
            for (const x of off[today] || []) ids.add(x.id);
            if (moviesCache && moviesCache.indexOf(m) >= 0 && ids.size) m.cinemaCount = ids.size;
          }).catch(() => void 0));
        }
      }
      for (const m of merged) m.pre = preOf(m);
      const soon = merged.filter((m) => m.comingSoon).sort((a, b) => (a.release || "9999").localeCompare(b.release || "9999"));
      moviesHad = metaOn ? had : { meta: true, chain: true, near: true };
      moviesCache = [...merged.filter((m) => !m.comingSoon && !m.noShowToday), ...merged.filter((m) => m.noShowToday), ...soon];
      await Promise.race([loadMeta().catch(() => null), delay(1500)]);
      fixListRelease();
      if (!again) lateWake();
      if (later.length) await Promise.race([Promise.all(later.map((f) => f())), delay(1200)]);
    }
  }
  async function twReleaseDate(slug) {
    const r = await get(`${TW}/movies/${encodeURIComponent(slug).replace(/%3A/gi, ":")}/`);
    if (!r.ok) throw new Error("no page");
    return (r.body.match(/"datePublished":"(\d{4}-\d{2}-\d{2})/) || [])[1] || "";
  }
  function releaseLabel(d) {
    return d && /^\d{4}-\d{2}-\d{2}/.test(d) ? `${d.slice(0, 10).replace(/-/g, "/")} 上映` : "";
  }
  function enOf(title) {
    const k = normTitle(title);
    const m = (moviesCache || []).find((x) => normTitle(x.title) === k);
    return m && m.en || "";
  }
  function releaseOf(title) {
    title = filmTitle(title);
    const k = normTitle(title), b = normTitle(baseTitle(title));
    const m = (moviesCache || []).find((x) => normTitle(x.title) === k) || (moviesCache || []).find((x) => normTitle(baseTitle(x.title)) === b);
    if (m?.release) return m.release;
    const ck = communityKey(title), bx = boxData?.list.find((x) => communityKey(x.name) === ck);
    return bx ? boxDay(bx).d : "";
  }
  function oldFilm(title, release) {
    if (isMono(title) || comboIs(title)) return null;
    const today = todayTPE(), d0 = String(release || releaseOf(title) || "").slice(0, 10), thisY = Number(today.slice(0, 4));
    if (d0 > today) return null;
    const e = metaLast ? metaLast.movies[normTitle(title)] || metaLast.movies[normTitle(baseTitle(title))] : null;
    const im = e && e.im || null, rr = e && e.rr && im && e.rr.id === im.id ? e.rr : null;
    const stale = !!d0 && dayGap(today, d0) >= 300, y = im && im.year || 0, re = saysRerun(title) || !!(rr && rr.r);
    if (!stale && !re && !(y && thisY - y >= 5)) return null;
    const old = y && y < thisY ? `${y} 年的片` : "";
    if (!re && !old && !stale) return null;
    const ck = communityKey(title), bx = stale && boxData ? boxData.list.find((x) => communityKey(x.name) === ck) : null, bd = bx ? boxDay(bx).d : "";
    const d = d0 && !stale ? d0 : rr && rr.d || (bd && bd <= today && dayGap(today, bd) < 300 ? bd : "");
    return { tag: re ? "重映" : old, text: re ? old ? `重映（${old}）` : "重映" : old, d };
  }
  function boxOfficeLines(x, by = "week", past = false) {
    const week = x.week !== null && !x.since ? `當週 ${money(x.week)}` : "";
    const total = `累計 ${money(x.total)}`;
    return [
      // 排的是哪一種，就把那個數字放前面
      by === "year" ? total : by === "total" ? [total, week].filter(Boolean).join("｜") : x.since ? `上映至${past ? "當時" : "今"} ${money(x.total)}` : [week, total].filter(Boolean).join("｜"),
      // 年度排行混著已經下檔的片：還在上映的標出來
      [by === "year" && x.showing ? "上映中" : "", boxMainCountry(x.country), boxDayLabel(x), x.theaters ? `${x.theaters} 間戲院` : ""].filter(Boolean).join("｜")
    ];
  }
  function boxSorts(b) {
    const out = [{ id: "week", label: b.mode === "week" ? "週次" : "近期" }];
    if (b.mode === "week") out.push({ id: "total", label: "累計" });
    if (boxYears(b).length) out.push({ id: "year", label: "年度" });
    return out;
  }
  function boxYears(b) {
    const ys = Object.keys(b.years || {}).filter((y) => (b.years[y] || []).length);
    if (!ys.length && b.year && b.year.length) ys.push(b.end.slice(0, 4));
    return ys.sort().reverse();
  }
  function boxYearsPicked(b, years) {
    const all = boxYears(b);
    const picked = (years || []).filter((y) => all.indexOf(y) >= 0).sort();
    return picked.length ? picked : all.slice(0, 1);
  }
  var yearText = (ys) => ys.length === 1 ? ys[0] : ys.every((y, i) => !i || Number(y) === Number(ys[i - 1]) + 1) ? `${ys[0]}–${ys[ys.length - 1]}` : ys.join("、");
  function boxOfficeBy(b, by, years, week) {
    if (by === "week") {
      const w = boxWeekPicked(b, week);
      return w.past ? b.weekLists && b.weekLists[w.id] || [] : b.list;
    }
    if (by === "year") {
      const ys = boxYearsPicked(b, years);
      const of = (y) => b.years && b.years[y] || (y === b.end.slice(0, 4) ? b.year || [] : []);
      if (ys.length === 1) return of(ys[0]);
      return ys.flatMap(of).sort((x, y) => y.total - x.total).map((x, i) => ({ ...x, rank: i + 1 }));
    }
    if (by !== "total") return b.list;
    return b.list.slice().sort((x, y) => y.total - x.total).map((x, i) => ({ ...x, rank: i + 1 }));
  }
  var COUNTRY_ALIAS = { 中國大陸: "中國", 大陸: "中國", 中華民國: "台灣", 臺灣: "台灣", 南韓: "韓國", 澳大利亞: "澳洲", Australia: "澳洲", France: "法國", 美: "美國", 法: "法國", 日: "日本", 德: "德國", 北馬其頓: "馬其頓" };
  function boxMainCountry(country) {
    const first = String(country || "").split(/##|[\/、,，;；]/)[0].trim();
    return COUNTRY_ALIAS[first] || first;
  }
  function boxCountryText(country) {
    const parts = String(country || "").split(/##|[\/、,，;；]/).map((c) => c.trim()).filter(Boolean).map((c) => COUNTRY_ALIAS[c] || c);
    return parts.filter((c, i) => parts.indexOf(c) === i).join("、");
  }
  var BOX_COUNTRY_NOTE = "全台灣票房，只篩選出品國，可複選。";
  var issuerTag = (picked) => !picked.length ? "" : `｜${picked.length > 2 ? `${picked[0]} 等 ${picked.length} 家` : picked.join("、")}發行`;
  var boxCountryTag = (picked) => !picked.length ? "" : `｜${picked.length > 3 ? `${picked.slice(0, 2).join("、")} 等 ${picked.length} 國` : picked.join("、")}出品`;
  var boxCountriesPicked = (options, picked) => options.map((c) => c.id).filter((id) => picked.indexOf(id) >= 0);
  function boxCountries(list) {
    const n = {};
    for (const x of list) {
      const c = boxMainCountry(x.country);
      if (c) n[c] = (n[c] || 0) + 1;
    }
    return Object.keys(n).map((id) => ({ id, count: n[id] })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  }
  function boxByCountry(list, picked) {
    if (!picked.length) return list;
    return list.filter((x) => picked.indexOf(boxMainCountry(x.country)) >= 0).map((x, i) => ({ ...x, rank: i + 1 }));
  }
  var ISSUER_ALIAS = {
    牽猴子整合行銷: "牽猴子",
    暗光鳥娛樂: "暗光鳥",
    双喜電影發行: "台北双喜電影發行",
    新竹市文化局: "新竹市政府文化局",
    采昌: "采昌國際多媒體",
    可樂: "可樂藝術文創",
    傳影: "傳影互動",
    佳映: "佳映娛樂國際",
    向洋: "向洋影業",
    天馬行空數為: "天馬行空數位",
    聨影企業: "聯影企業",
    灣電影文化協會: "台灣電影文化協會"
  };
  function boxMainIssuer(issue) {
    const first = String(issue || "").split(/[、,，\/]/)[0].trim();
    const wide = first.replace(/（/g, "(").replace(/）/g, ")").replace(/([^\x00-\x7f])\s+/g, "$1").replace(/\s+([^\x00-\x7f])/g, "$1");
    const id = wide.replace(/(?:美商|香港商|英屬[^商]*商|新加坡商|日商)/g, "").replace(/(?:股份)?(?:有?限)?[公更]司.*$/, "").replace(/台灣分公司$/, "").trim() || first;
    return ISSUER_ALIAS[id] || id;
  }
  var issuersNow = (ids) => ids.map((id) => boxMainIssuer(id)).filter((id, i, all) => !!id && all.indexOf(id) === i);
  function boxIssuers(list) {
    const n = {};
    for (const x of list) {
      const c = boxMainIssuer(x.issue);
      if (c) n[c] = (n[c] || 0) + 1;
    }
    return Object.keys(n).map((id) => ({ id, count: n[id] })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id));
  }
  function boxFacets(items, picked, seen = []) {
    const keys = ["g", "c", "i"], known = (k, l) => l.some((x) => k === "g" ? x.g.length > 0 : !!x[k]);
    const vals = (x, k) => k === "g" ? x.g.length ? x.g : [GENRE_NONE] : x[k] ? [x[k]] : [];
    const tally = (l, k) => {
      const n = {};
      for (const x of l) for (const v of vals(x, k)) n[v] = (n[v] || 0) + 1;
      return n;
    };
    const ids = {}, sel = {};
    for (const k of keys) {
      if (!known(k, items)) {
        ids[k] = [];
        sel[k] = [];
        continue;
      }
      const n = tally(items, k), more = tally(seen, k);
      ids[k] = Object.keys(n).sort((a, b) => Number(a === GENRE_NONE) - Number(b === GENRE_NONE) || n[b] - n[a] || a.localeCompare(b));
      for (const id of picked[k] || []) if (!n[id] && more[id]) ids[k].push(id);
      sel[k] = ids[k].filter((id) => (picked[k] || []).indexOf(id) >= 0);
    }
    const pass = (x, k) => !sel[k].length || vals(x, k).some((v) => sel[k].indexOf(v) >= 0);
    const of = (k) => {
      const l = items.filter((x) => x.ok && keys.every((o) => o === k || pass(x, o))), n = tally(l, k);
      return { opts: ids[k].map((id) => ({ id, count: n[id] || 0 })), sel: sel[k], all: l.length };
    };
    return { g: of("g"), c: of("c"), i: of("i"), noBox: items.filter((x) => x.ok && !x.c && !x.i && pass(x, "g")).length };
  }
  function issuerRecent(b, ids, days = 30) {
    const out = {};
    for (const id of ids) out[id] = [];
    if (!b || !b.years || !ids.length) return out;
    const since = addDays(todayTPE(), -days);
    for (const y of Object.keys(b.years).sort().reverse().slice(0, 2)) {
      for (const x of b.years[y]) {
        if (!x.release || x.release < since) continue;
        const id = boxMainIssuer(x.issue);
        if (out[id]) out[id].push(x);
      }
    }
    for (const id of ids) out[id].sort((a, c) => c.release.localeCompare(a.release));
    return out;
  }
  function boxByIssuer(list, picked) {
    if (!picked.length) return list;
    return list.filter((x) => picked.indexOf(boxMainIssuer(x.issue)) >= 0).map((x, i) => ({ ...x, rank: i + 1 }));
  }
  function ticketsText(n) {
    if (n >= 1e8) return `${(n / 1e8).toFixed(2).replace(/\.?0+$/, "")} 億`;
    if (n >= 1e4) return `${(n / 1e4).toFixed(n >= 1e6 ? 0 : 1).replace(/\.0$/, "")} 萬`;
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  var BOX_RELEASE_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/box-release.json";
  var boxRelNow = null;
  function loadBoxRelease() {
    const job = loadServed("box-release", BOX_RELEASE_URL, 24 * 400, (d) => !!d.box && typeof d.box === "object").then((d) => {
      if (d) boxRelNow = d;
    }).catch(() => void 0);
    return Promise.race([job, delay(2500)]);
  }
  function setBoxRelease(d) {
    boxRelNow = d;
  }
  var dayGap = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
  function boxDay(x, m) {
    const off = (x.release || "").slice(0, 10), r = boxRelNow ? boxRelNow.box[`${x.name}|${off}`] : void 0;
    if (r && r[0] > off) return { d: r[0], ap: r[1] === 1, un: r[1] === 2 && r[0] > todayTPE(), early: true };
    const tw = m ? (m.release || "").slice(0, 10) : "";
    if (off && tw && tw > off && dayGap(tw, off) <= 60) return { d: tw, ap: false, un: false, early: true };
    return { d: off, ap: false, un: false, early: false };
  }
  function boxDayLabel(x, m) {
    const r = boxDay(x, m);
    return r.un ? "上映日期未定" : r.ap ? `${r.d.replace(/-/g, "/")} 當週上映` : releaseLabel(r.d);
  }
  function boxStatus(x, m) {
    if (m && !m.comingSoon) return m.pre ? "pre" : nextShow(m) ? "next" : "now";
    const today = todayTPE(), r = boxDay(x, m);
    if (r.un) return "none";
    if (r.d > today) return "soon";
    if (r.d && dayGap(today, r.d) <= 7) return "none";
    return !boxRelNow && r.d && dayGap(today, r.d) <= 90 ? "none" : "off";
  }
  var statusText = (s, m) => s === "next" && m ? nextShow(m) : STATUS_LABEL[s];
  var STATUS_LABEL = { now: "上映中", pre: "搶先場", off: "已下檔", soon: "即將上映", none: "目前沒有場次" };
  function boxStatusNote(x) {
    const s = boxStatus(x), r = boxDay(x);
    if (s === "soon") return `這部片還沒正式上映，影城還沒有排場次。${r.early ? "下面的票房是上映前的場次賣出的。" : ""}`;
    if (s === "none") return "目前沒有這部片的場次。";
    return "這部片已經下檔，場次通目前沒有它的場次。";
  }
  var boxRunTag = (x, b = boxFullLatest) => {
    if (boxIsRerun(x, b)) return "重映";
    const y = boxOrigYear(x);
    return y ? `${y} 年的片` : boxHasLaterRun(x, b) ? "首輪" : "";
  };
  var BOXOFFICE_INFO_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/dist/boxoffice-info-";
  var boxInfoMem = {};
  async function boxInfo(x) {
    const y = (x.release || "").slice(0, 4);
    if (!/^20\d\d$/.test(y)) return null;
    const all = await (boxInfoMem[y] ||= (async () => {
      const r = await platform().fetchText(`${BOXOFFICE_INFO_URL}${y}.json?t=${Math.floor(Date.now() / 36e5)}`, { accept: "application/json" });
      const d = r.status === 200 ? JSON.parse(r.body) : null;
      return d && d.info || {};
    })().catch(() => {
      delete boxInfoMem[y];
      return {};
    }));
    const v = all[x.name + "|" + x.release];
    return v ? { issue: v[0] || "", produce: v[1] || "", tickets: Number(v[2]) || 0 } : null;
  }
  async function boxInfoBy(title) {
    const b = await loadBoxOffice().catch(() => null);
    const k = communityKey(title);
    const x = b ? b.list.find((i) => communityKey(i.name) === k) : null;
    if (!x) return null;
    return { x, info: await boxInfo(x).catch(() => null) };
  }
  var boxFullLatest = null;
  var yearRatingsLatest = null;
  var rerunIndex = /* @__PURE__ */ new WeakMap();
  var rerunIdIndex = /* @__PURE__ */ new WeakMap();
  var rerunByName = (name) => /重映|修復|週年|周年|[紀記]念版|數位經典|經典劇場|特別版/.test(name || "");
  var saysRerun = (name) => /重映|再映/.test(name || "");
  var SAME_SHOW_DAYS = 45;
  function boxImdb(x) {
    const adm = identOverNow[overKeyOf(x.name, x.release)];
    if (adm && /^tt\d+$/.test(adm.id)) return adm.id;
    const rec = yearRatingsLatest ? yearRatingsLatest.ratings[yearRatingKey(x.name, x.release)] : null;
    return rec && rec.id || "";
  }
  var plainName = (s) => String(s || "").toLowerCase().replace(/[\s:：．.。・·,，、!！?？'"「」《》\-—_]/g, "");
  function sameFilmRuns(a, c) {
    if (!a.release || !c.release || Math.abs(Date.parse(a.release) - Date.parse(c.release)) <= 300 * 864e5) return false;
    if (a.country && c.country && boxMainCountry(a.country) !== boxMainCountry(c.country)) return false;
    const [p, q] = a.release < c.release ? [a, c] : [c, a], pd = boxDay(p);
    if (pd.early && Math.abs(dayGap(pd.d, q.release)) <= 60) return false;
    const ia = boxImdb(a), ic = boxImdb(c);
    if (ia && ic && ia !== ic) return false;
    if (isMono(a.name) !== isMono(c.name)) return false;
    if (ia && ia === ic && a.country && c.country) return true;
    if (plainName(a.name) === plainName(c.name)) return true;
    const plainOf = (x) => !/[（(［\[]/.test(x.name) && !rerunByName(x.name);
    return rerunByName(a.name) && plainOf(c) || rerunByName(c.name) && plainOf(a);
  }
  function boxRuns(x, b = boxFullLatest) {
    if (!b || !b.years || !x || !x.release) return [x];
    let idx = rerunIndex.get(b);
    if (!idx) {
      idx = {};
      for (const y of Object.keys(b.years)) for (const i of b.years[y]) {
        const k = communityKey(i.name);
        if (k && i.release) (idx[k] ||= []).push(i);
      }
      for (const k of Object.keys(idx)) idx[k].sort((p, q) => p.release.localeCompare(q.release));
      rerunIndex.set(b, idx);
    }
    const same = (p, q) => p.name === q.name && p.release === q.release;
    let ids = rerunIdIndex.get(b);
    if (!ids || ids.of !== yearRatingsLatest) {
      const map = {};
      if (yearRatingsLatest) for (const y of Object.keys(b.years)) for (const i of b.years[y]) {
        const r = i.release ? yearRatingsLatest.ratings[yearRatingKey(i.name, i.release)] : null;
        if (r && r.id) (map[r.id] ||= []).push(i);
      }
      rerunIdIndex.set(b, ids = { of: yearRatingsLatest, map });
    }
    const near = (i) => [...idx[communityKey(i.name)] || [], ...ids.map[boxImdb(i)] || []];
    let group = near(x);
    const runs = [group.find((i) => same(i, x)) || x];
    for (let grew = true; grew; ) {
      grew = false;
      for (const i of group) if (!runs.some((r) => same(r, i)) && runs.some((r) => sameFilmRuns(r, i))) {
        runs.push(i);
        grew = true;
      }
      if (grew) group = runs.flatMap(near);
    }
    return runs.sort((p, q) => p.release.localeCompare(q.release));
  }
  function boxFirstRun(x, b = boxFullLatest) {
    const first = boxRuns(x, b)[0];
    return first && x.release && dayGap(x.release.slice(0, 10), first.release.slice(0, 10)) > SAME_SHOW_DAYS ? first : null;
  }
  var boxHasLaterRun = (x, b = boxFullLatest) => boxRuns(x, b).some((r) => dayGap(r.release.slice(0, 10), x.release.slice(0, 10)) > SAME_SHOW_DAYS);
  function boxRunsName(x) {
    return boxRuns(x).map((r) => r.name).sort((a, c) => plainName(a).length - plainName(c).length)[0] || x.name;
  }
  function boxRunRows(x) {
    const runs = boxRuns(x);
    if (runs.length < 2) return [];
    const base = plainName(boxRunsName(x));
    const rows = runs.map((r) => ({
      run: r,
      title: `${boxDay(r).d.replace(/-/g, "/")}　${boxRunTag(r) || "首輪"}`,
      // 別次上映的片名跟這部片本來的名字不一樣（特別版、數位修復版…）才另外寫出來；其餘只寫戲院數
      note: [plainName(r.name) !== base && !(r.name === x.name && r.release === x.release) ? r.name : "", r.theaters ? `${r.theaters} 間戲院` : ""].filter(Boolean).join("｜"),
      value: money(r.total),
      current: r.name === x.name && r.release === x.release
    }));
    let shows = 0, last = "";
    for (const r of runs) {
      const d = r.release.slice(0, 10);
      if (!last || dayGap(d, last) > SAME_SHOW_DAYS) shows++;
      last = d;
    }
    rows.push({ run: null, title: "已收錄合計", note: `${shows} 次上映`, value: money(runs.reduce((n, r) => n + (r.total || 0), 0)), current: false });
    return rows;
  }
  function boxOrigYear(x) {
    const r = yearRatingsLatest && x && x.release ? yearRatingsLatest.ratings[yearRatingKey(x.name, x.release)] : null;
    const y = r && r.y ? r.y : 0, shown = Number(String(x.release || "").slice(0, 4)) || 0;
    return y && shown && shown - y >= 5 ? y : 0;
  }
  var boxIsRerun = (x, b = boxFullLatest) => !!boxFirstRun(x, b) || saysRerun(x.name);
  function rerunDataReady() {
    if (boxFullLatest && yearRatingsLatest) return null;
    return Promise.all([loadBoxOfficeFull().catch(() => null), loadYearRatings().catch(() => null)]);
  }
  function boxInfoRows(x, info, m) {
    const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    const rows = [];
    if (x.country) rows.push(["出品國別", boxCountryText(x.country)]);
    if (info && info.issue || x.issue) rows.push(["發行", info && info.issue || x.issue || ""]);
    if (info && info.produce) rows.push(["出品", info.produce]);
    const day = boxDay(x, m), slash = (d) => d.replace(/-/g, "/");
    rows.push(["上映日期", day.un ? "未定" : slash(day.d) + (day.ap ? " 當週" : "")]);
    if (day.early) rows.push(["票房起算日", slash(x.release)]);
    const first = boxFirstRun(x), orig = boxOrigYear(x), rerun = boxIsRerun(x);
    if (!day.un && day.d <= todayTPE()) {
      const kind = first ? `重映（${boxDay(first).d.slice(0, 4)} 年上映過）` : rerun && orig ? `重映（${orig} 年的片）` : boxRunTag(x);
      if (kind) rows.push(["上映類型", kind]);
    }
    if (x.theaters) rows.push(["放映戲院（累計）", `${x.theaters} 間`]);
    if (x.week !== null && !x.since) rows.push(["當週票房", money(x.week)]);
    rows.push([rerun || orig ? "這次上映累計" : "累計票房", `${money(x.total)}（${num(x.total)} 元）`]);
    if (first) {
    } else if (rerun) rows.push(["先前上映票房", "官方資料從 2016 年開始，沒有更早的紀錄"]);
    const tickets = info && info.tickets || x.tickets || 0;
    if (tickets) {
      rows.push(["累計票數", `${num(tickets)} 張`]);
      rows.push(["平均票價", `${num(x.total / tickets)} 元`]);
    }
    return rows;
  }
  function boxOfficeTitle(b, by, years, week) {
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    if (by === "week" && boxWeekPicked(b, week).past) {
      const o = boxWeekOptions(b).find((x) => x.id === week);
      return `${o ? o.label : ""} 週票房（${o ? o.note : "過去"}）`;
    }
    if (by === "year") return `${yearText(boxYearsPicked(b, years))} 年度總排行（截至 ${md(b.end)}）`;
    if (by === "total") return `上映中｜累計票房（截至 ${md(b.end)}）`;
    return b.mode === "week" ? `上映中｜${md(b.start)}–${md(b.end)} 週票房` : boxOfficeLabel(b);
  }
  var BOX_PAGE = 100;
  function boxOfficeFooter(b, by, years, week) {
    const src = `這是全台灣戲院的票房。資料來源：${b.source}。官方每週更新一次。`;
    if (by === "week" && boxWeekPicked(b, week).past)
      return `這是那一週的排行：「當週」是那七天的票房，「累計」算到那一週為止。那時候上映的片，現在可能已經下檔。標「上映至當時」的是官方那一週才第一次列入的新片，數字是上映以來的累計。${src}`;
    if (by === "year") {
      const ys = boxYearsPicked(b, years);
      return `${yearText(ys)} 年上映、有票房紀錄的電影依累計票房排序；已經下檔的也在裡面，標「上映中」的是這一週還有賣出票的。年度依官方票房登記的日期歸屬，票房是上映以來的累計。一次顯示 100 部，舊片的海報會慢慢補上，找不到的用預設海報。${src}`;
    }
    const scope = `只排上映中的電影：這一週有賣出票的共 ${b.list.length} 部，已經下檔的不在裡面（看「年度」）。`;
    return by === "total" ? `${scope}${src}` : `${scope}${boxOfficeNote(b)}${src}`;
  }
  var RATE_HIDDEN = (() => {
    try {
      const a = globalThis.__HIDE_RATINGS;
      return new Set(Array.isArray(a) ? a.filter((x) => /^(imdb|tmdb|tomato|popcorn)$/.test(String(x))).map(String) : []);
    } catch (_) {
      return /* @__PURE__ */ new Set();
    }
  })();
  var rateShown = (kind) => !RATE_HIDDEN.has(kind);
  var RATE_SOURCES = [{ id: "imdb", label: "IMDb" }, { id: "tmdb", label: "TMDB" }, { id: "tomato", label: "番茄指數（影評）" }, { id: "popcorn", label: "爆米花指數（觀眾）" }, { id: "community", label: "片刻評分（本 App）" }];
  var COMMUNITY_MIN = 3;
  function loadBoxFor(scope, sort, week) {
    return scope === "year" ? loadBoxOfficeFull() : sort === "week" && week ? loadBoxOfficeWeeks() : loadBoxOffice();
  }
  var mdOf = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  var mdY = (d) => `${d.slice(0, 4) === todayTPE().slice(0, 4) ? "" : d.slice(0, 4) + "/"}${mdOf(d)}`;
  var dayShort = (d) => d ? mdY(d) + (d.slice(0, 10) > todayTPE() ? " 上映" : "") : "";
  function movieBoard(b, movies, opt = {}) {
    const yearOptions = b ? boxYears(b) : [];
    const scopes = [{ id: "now", label: "上映中", sub: "有場次的" }];
    if (yearOptions.length) scopes.push({ id: "year", label: "年度", sub: "含已下檔" });
    const scope = (opt.scope === "year" || opt.sort === "year") && yearOptions.length ? "year" : "now";
    const yearSorts = [{ id: "total", label: "票房" }, { id: "rating", label: "評分" }, { id: "cinemas", label: "累計院數" }, { id: "date", label: "上映日期" }, { id: "tickets", label: "累計票數" }, { id: "price", label: "平均票價" }];
    const sortsAll = [{ id: "cinemas", label: "放映影城" }];
    if (b) sortsAll.push({ id: "week", label: b.mode === "week" ? "週次票房" : "近期票房" });
    if (b && b.mode === "week") sortsAll.push({ id: "total", label: "累計票房" });
    sortsAll.push({ id: "rating", label: "評分" }, { id: "date", label: "上映日期" });
    if (b) sortsAll.push({ id: "tickets", label: "累計票數" }, { id: "price", label: "平均票價" });
    const sort = scope === "year" ? yearSorts.some((x) => x.id === opt.sort) ? opt.sort : "total" : sortsAll.some((x) => x.id === opt.sort) ? opt.sort : sortsAll[0].id;
    const k = (opt.query || "").trim().toLowerCase();
    const hit = (name, en) => !k || `${name} ${en || ""}`.toLowerCase().includes(k);
    const match = boxMatcher(movies);
    const selYears = b ? boxYearsPicked(b, opt.years) : [];
    const wk = b ? boxWeekPicked(b, opt.week) : { id: "", past: false };
    const orders = (scope === "year" ? yearSorts : sortsAll).map((x) => ({ id: x.id, label: x.label }));
    const yearSummary = selYears.length > 1 && selYears.length === yearOptions.length ? `全部（${yearOptions[yearOptions.length - 1]}–${yearOptions[0]}）` : selYears.join("、");
    const asc = !!opt.asc;
    const order = sort;
    const dirs = order === "date" ? [{ id: "desc", label: "新到舊" }, { id: "asc", label: "舊到新" }] : order === "cinemas" || order === "tickets" ? [{ id: "desc", label: "多到少" }, { id: "asc", label: "少到多" }] : [{ id: "desc", label: "高到低" }, { id: "asc", label: "低到高" }];
    const dirTag = asc ? `｜${dirs[1].label}` : "";
    const rates = RATE_SOURCES.filter((r) => rateShown(r.id));
    const rate = rates.some((r) => r.id === opt.rate) ? opt.rate : rates[0].id;
    const fewLast = opt.fewLast !== false;
    const rangeSummary = scope === "year" ? `${yearSummary} 年上映` : "上映中";
    const mdW = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const base = { boxEnd: scope !== "year" && b && b.mode === "week" ? b.end : "", boxRange: scope !== "year" && b && b.mode === "week" ? `${mdW(b.start)}–${mdW(b.end)}` : "", rangeSummary, fewLast, fewOption: order === "rating" && (rate === "imdb" || rate === "tmdb" || rate === "community"), asc, dirs, rate, rates: order === "rating" ? rates : [], rateSummary: rates.find((r) => r.id === rate).label, scope, scopes, sort, order, orders, years: yearOptions, selYears, weeks: [], selWeek: wk.id, restTitle: "", restFooter: "", weekSummary: "", yearSummary };
    const yrG = opt.yearRatings ? opt.yearRatings.ratings : null;
    const mtG = opt.meta ? opt.meta.movies : null;
    const tmdbNow = (name) => {
      const e = mtG ? mtG[normTitle(name)] || mtG[communityKey(name)] : null;
      const t = e && e.r ? e.r.tmdb : null;
      return t && t.score ? { s: t.score, n: t.votes || 0 } : null;
    };
    const gOf = (name, release) => {
      const ov = opt.genreOver ? opt.genreOver[overKeyOf(name, release)] : null;
      if (ov && ov.length) return genreNames(ov);
      const r = yrG ? yrG[yearRatingKey(name, release || "")] : null;
      if (r && r.g) return genreNames(r.g);
      const e = mtG ? mtG[normTitle(name)] || mtG[normTitle(baseTitle(name))] : null;
      return e && e.g ? genreNames(e.g) : [];
    };
    const gBoxMem = /* @__PURE__ */ new Map();
    const gOfBox = (x) => {
      const k2 = `${x.name}|${x.release || ""}`, had = gBoxMem.get(k2);
      if (had) return had;
      let a = gOf(x.name, x.release);
      if (!a.length) {
        const m = match(x.name);
        if (m && m.title !== x.name) a = gOf(m.title, x.release);
      }
      gBoxMem.set(k2, a);
      return a;
    };
    const facetOf = (x, ok = true) => ({ g: gOfBox(x), c: boxMainCountry(x.country), i: boxMainIssuer(x.issue), ok });
    const picks = { g: opt.genres, c: opt.countries, i: opt.issuers };
    const facetOut = (F2) => ({
      countries: F2.c.opts,
      selCountries: F2.c.sel,
      countrySummary: landText(F2.c.sel, F2.c.all),
      issuers: F2.i.opts,
      selIssuers: F2.i.sel,
      issuerSummary: landText(F2.i.sel, F2.i.all),
      genres: F2.g.opts,
      selGenres: F2.g.sel,
      genreSummary: landText(F2.g.sel, F2.g.all),
      facetAll: { country: F2.c.all, issuer: F2.i.all, genre: F2.g.all },
      noBox: F2.noBox
    });
    const gHit = (names, sel) => !sel.length || (names.length ? names.some((g) => sel.indexOf(g) >= 0) : sel.indexOf(GENRE_NONE) >= 0);
    const landText = (land2, total) => land2.length ? land2.join("、") : `全部（${total} 部）`;
    const priceOf = (x) => x.tickets ? x.total / x.tickets : 0;
    const moneyKey = (x) => sort === "tickets" ? x.tickets ? { tier: 1, v: x.tickets, hi: { kind: "tickets", text: ticketsText(x.tickets), tier: "none", note: "張票" } } : { tier: 0, v: 0, hi: { kind: "tickets", text: "–", tier: "none" } } : x.tickets ? { tier: 1, v: priceOf(x), hi: { kind: "price", text: `${Math.round(priceOf(x))} 元`, tier: "none", note: "平均票價" } } : { tier: 0, v: 0, hi: { kind: "price", text: "–", tier: "none" } };
    const boxEntry = (x, by, past, old) => {
      const m = match(x.name) || null;
      const info = boxOfficeLines(x, by, past)[1];
      const weekly = x.week !== null && !x.since;
      const hi = by === "week" ? weekly ? { kind: "money", text: money(x.week), tier: "none", note: "當週" } : { kind: "money", text: money(x.total), tier: "none", note: past ? "上映至當時" : "上映至今" } : { kind: "money", text: money(x.total), tier: "none", note: "累計" };
      const other = by === "week" ? weekly ? `累計 ${money(x.total)}` : "" : by === "total" && weekly ? `當週 ${money(x.week)}` : "";
      const day = boxDay(x), nowInfo = [boxMainCountry(x.country), day.un ? "上映日期未定" : day.ap ? `${mdY(day.d)} 當週上映` : dayShort(day.d)].filter(Boolean).join("｜");
      const lines = scope === "now" ? [nowInfo, by === "week" ? other : ""] : other ? [other, info] : [info, ""];
      const st = past ? "now" : boxStatus(x, m);
      return { key: `${x.name}|${x.release}`, rank: x.rank, name: x.name, x, m, lines, light: old && !m, hi, ...st !== "now" ? { status: st } : {} };
    };
    if (b && scope === "year") {
      const everyone = boxOfficeBy(b, "year", selYears, wk.id);
      const st = opt.status && /^(now|soon|none|off)$/.test(opt.status) ? opt.status : "";
      const stIs = (x, m, id) => {
        const v = boxStatus(x, m);
        return v === id || id === "now" && (v === "pre" || v === "next");
      };
      const F2 = boxFacets(everyone.map((x) => {
        const m = k || st ? match(x.name) || null : null;
        return facetOf(x, hit(x.name, m?.en) && (!st || stIs(x, m, st)));
      }), picks);
      const land2 = F2.c.sel, firm2 = F2.i.sel, genSel2 = F2.g.sel;
      const poolCF = boxByIssuer(boxByCountry(everyone, land2), firm2);
      const pool2 = genSel2.length ? poolCF.filter((x) => gHit(gOfBox(x), genSel2)) : poolCF;
      const yr = opt.yearRatings ? opt.yearRatings.ratings : {};
      const noneHi = (kind, note) => ({ kind, text: "–", tier: "none", ...note ? { note } : {} });
      const theatersOf = (x, m) => Math.max(x.theaters || 0, m && !m.comingSoon ? m.cinemaCount || 0 : 0);
      const dateOf = (x, m) => {
        const r = boxDay(x, m);
        return r.un ? "" : r.d;
      };
      const keyOf2 = (x, m) => {
        if (sort === "date") {
          const d = dateOf(x, m);
          return d ? { tier: 1, v: Number(d.replace(/-/g, "")) || 0, hi: { kind: "date", text: mdOf(d), tier: "none", note: d.slice(0, 4) } } : { tier: 0, v: 0, hi: noneHi("date", "日期不明") };
        }
        if (sort === "cinemas") {
          const th = theatersOf(x, m);
          return th ? { tier: 1, v: th, hi: { kind: "cinemas", text: String(th), tier: "none", note: "累計院數" } } : { tier: 0, v: 0, hi: noneHi("cinemas") };
        }
        if (sort === "rating") {
          if (rate === "community") {
            const ck = dataKey(x.name, x.release), c = opt.community && opt.community[ck] ? fromDist(opt.community[ck], 0) : null;
            if (!c || !c.n) return { tier: 0, v: 0, hi: noneHi("community", "還沒有人評分") };
            {
              const few = c.n < COMMUNITY_MIN;
              return { tier: few && fewLast ? 1 : 2, v: c.avg, hi: { kind: "community", text: c.avg.toFixed(1), tier: ratingTier("imdb", c.avg), note: few ? `${c.n} 人・未滿 ${COMMUNITY_MIN}` : `${c.n} 人` } };
            }
          }
          const r = yr[yearRatingKey(x.name, x.release)];
          const i = r && r.i ? { s: r.i, few: (r.v || 0) < 500 } : m && m.score ? { s: m.score, few: !!m.scoreFew } : null;
          const t = r && r.t !== void 0 ? r.t : m ? m.tomato : void 0;
          const p = r && r.p !== void 0 ? r.p : m ? m.popcorn : void 0;
          if (rate === "tmdb") {
            const tm = r && r.m ? { s: r.m, n: r.mn || 0 } : tmdbNow(x.name);
            return tm ? { tier: tmdbFew(tm.n) && fewLast ? 1 : 2, v: tm.s, hi: { kind: "tmdb", text: tm.s.toFixed(1), tier: tmdbTier(tm.s), ...tmdbFew(tm.n) ? { note: "評分人數少" } : {} } } : { tier: 0, v: 0, hi: noneHi("tmdb") };
          }
          if (rate === "tomato") return t !== void 0 ? { tier: 2, v: t, hi: { kind: "tomato", text: `${t}%`, tier: tomatoTier(t, r && r.t !== void 0 ? !!r.c : !!(m && m.tomatoCert)), note: tomatoLabel(t, r && r.t !== void 0 ? !!r.c : !!(m && m.tomatoCert)) } } : { tier: 0, v: 0, hi: noneHi("tomato") };
          if (rate === "popcorn") return p !== void 0 ? { tier: 2, v: p, hi: { kind: "popcorn", text: `${p}%`, tier: popcornTier(p, r && r.p !== void 0 ? !!r.h : !!(m && m.popcornCert)), note: popcornLabel(p, r && r.p !== void 0 ? !!r.h : !!(m && m.popcornCert)) } } : { tier: 0, v: 0, hi: noneHi("popcorn") };
          return i ? { tier: i.few && fewLast ? 1 : 2, v: i.s, hi: { kind: "imdb", text: i.s.toFixed(1), tier: ratingTier("imdb", i.s), ...i.few ? { note: "評分人數少" } : {} } } : { tier: 0, v: 0, hi: noneHi("imdb") };
        }
        if (sort === "tickets" || sort === "price") return moneyKey(x);
        return { tier: 1, v: x.total, hi: { kind: "money", text: money(x.total), tier: "none" } };
      };
      const keyedAll = pool2.map((x) => {
        const m = match(x.name) || null;
        return { x, m, k: keyOf2(x, m), rank: sort === "total" ? x.rank : null };
      }).filter((e) => hit(e.x.name, e.m?.en));
      const stOf = (s) => keyedAll.filter((e) => stIs(e.x, e.m, s));
      const statusPicks = [{ id: "", label: "全部", count: keyedAll.length }, ...["now", "soon", "none", "off"].map((id) => ({ id, label: STATUS_LABEL[id], count: stOf(id).length })).filter((o) => o.count || o.id === "now" || o.id === "off" || o.id === st)];
      const keyed2 = st ? stOf(st) : keyedAll;
      if (sort === "rating" || sort === "cinemas" || sort === "tickets" || sort === "price") keyed2.slice().sort((a, c) => c.k.tier - a.k.tier || c.k.v - a.k.v).forEach((e, i) => {
        if (e.k.tier > 0) e.rank = i + 1;
      });
      keyed2.sort((a, c) => c.k.tier - a.k.tier || (asc ? a.k.v - c.k.v : c.k.v - a.k.v));
      const entries2 = keyed2.map(({ x, m, k: kk, rank }) => {
        const info = [boxRunTag(x, b), boxMainCountry(x.country), sort === "date" ? "" : boxDayLabel(x, m), theatersOf(x, m) && sort !== "cinemas" ? `${theatersOf(x, m)} 間戲院` : ""].filter(Boolean).join("｜");
        return { key: `${x.name}|${x.release}`, rank, name: x.name, x, m, lines: sort === "total" ? [info, ""] : [`票房 ${money(x.total)}`, info], light: !m, hi: kk.hi, status: boxStatus(x, m) };
      });
      const rateName2 = rates.find((r) => r.id === rate).label;
      const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
      const yt = yearText(selYears);
      const src = `這是全台灣戲院的票房。資料來源：${b.source}。官方每週更新一次。`;
      const cov = opt.yearRatings && opt.yearRatings.total ? `評分由伺服器慢慢建立中：全部 ${opt.yearRatings.total} 部已查 ${Object.keys(yr).length + opt.yearRatings.missed} 部，還沒查到的顯示「–」。` : "評分資料還在建立中，還沒查到的顯示「–」。";
      return {
        ...base,
        sorts: yearSorts,
        weeks: [],
        weekSummary: "",
        ...facetOut(F2),
        everyone: everyone.length,
        asOf: "",
        entries: entries2,
        rest: [],
        statusSel: st,
        statusPicks,
        title: (st ? STATUS_LABEL[st] + "｜" : "") + (sort === "total" ? `${yt} 年票房排行（截至 ${md(b.end)}）${dirTag}` : `${yt} 年上映 ${entries2.length} 部｜${sort === "date" ? asc ? "最早上映在前" : "最新上映在前" : sort === "rating" ? `${rateName2}${asc ? "低到高" : "高到低"}` : sort === "tickets" ? `累計票數${asc ? "少到多" : "多到少"}` : sort === "price" ? `平均票價${asc ? "低到高" : "高到低"}` : `累計院數${asc ? "少到多" : "多到少"}`}`) + boxCountryTag(land2) + issuerTag(firm2),
        footer: sort === "total" ? boxOfficeFooter(b, "year", selYears, wk.id) : `${yt} 年上映、有票房紀錄的電影（已經下檔的也在裡面）${sort === "date" ? "依正式上映日期排序；年度照官方票房登記的日期分，所以會有隔年才正式上映的片" : sort === "tickets" ? "依累計票數排序（上映以來賣出的票數）" : sort === "price" ? "依平均票價排序（累計票房 ÷ 累計票數；特殊廳、演唱會轉播的票價較高）" : sort === "rating" ? `依${rateName2}排序。${rate === "community" ? fewLast ? `未滿 ${COMMUNITY_MIN} 人的排在中間。` : `未滿 ${COMMUNITY_MIN} 人的也照分數一起排。` : cov}` : `依累計院數排序：上映以來放映過的戲院數（官方票房資料，算到 ${md(b.end)}）。還在上映的片，今天有場次的影城如果比官方的數字多，就用今天的數字，所以上映中和已下檔的片算法相同`}。${src}`.replace("。。", "。"),
        restTitle: "",
        restFooter: "",
        paged: true
      };
    }
    if (b && (sort === "week" || sort === "total" || sort === "tickets" || sort === "price")) {
      const extra2 = sort === "tickets" || sort === "price";
      const by = extra2 ? "total" : sort;
      const past = by === "week" && wk.past;
      const everyone = extra2 ? b.list.map((x) => ({ x, k: moneyKey(x) })).sort((a, c) => c.k.tier - a.k.tier || c.k.v - a.k.v).map(({ x }, i) => ({ ...x, rank: i + 1 })) : boxOfficeBy(b, by, selYears, wk.id);
      const ranked = {};
      for (const x of b.list) ranked[communityKey(x.name)] = true;
      const out = past ? [] : movies.filter((m) => !m.comingSoon && !ranked[communityKey(m.title)]);
      const boxF = (l) => l.map((x) => facetOf(x, hit(x.name, k ? match(x.name)?.en : "")));
      const F2 = boxFacets([...boxF(everyone), ...out.map((m) => ({ g: gOf(m.title, m.release || ""), c: "", i: "", ok: hit(m.title, m.en) }))], picks, past ? boxF(b.list) : []);
      const land2 = F2.c.sel, firm2 = F2.i.sel, genSel2 = F2.g.sel;
      const afterCF = boxByIssuer(boxByCountry(everyone, land2), firm2);
      const afterG = genSel2.length ? afterCF.filter((x) => gHit(gOfBox(x), genSel2)) : afterCF;
      const entries2 = afterG.map((x) => {
        const e = boxEntry(x, by, past, by === "year" || past);
        if (!extra2) return e;
        const kk = moneyKey(x);
        return { ...e, rank: kk.tier ? e.rank : null, hi: kk.hi, lines: [e.lines[0], `累計 ${money(x.total)}`] };
      }).filter((e) => hit(e.name, e.m?.en));
      if (asc) entries2.reverse();
      const left = land2.length || firm2.length ? [] : out.filter((m) => hit(m.title, m.en) && (!genSel2.length || gHit(gOf(m.title, m.release || ""), genSel2)));
      const restNew = left.filter((m) => (m.release || "").slice(0, 10) > b.end).length;
      const rest = left.map((m) => ({ key: m.slug, rank: null, name: m.title, x: null, m, lines: [movieLines(m)[0], ""], light: false }));
      return {
        ...base,
        sorts: scope === "year" ? [] : sortsAll,
        weeks: by === "week" ? boxWeekOptions(b) : [],
        weekSummary: by === "week" ? ((o) => o ? `${o.label}（${o.note}）` : "")(boxWeekOptions(b).find((o) => o.id === wk.id)) : "",
        ...facetOut(F2),
        everyone: everyone.length,
        asOf: past ? "" : mdOf(b.end),
        entries: entries2,
        rest,
        title: (extra2 ? `上映中｜${sort === "tickets" ? "累計票數" : "平均票價"}（截至 ${mdOf(b.end)}）` : boxOfficeTitle(b, by, selYears, wk.id)) + dirTag + boxCountryTag(land2) + issuerTag(firm2),
        footer: extra2 ? `只排上映中的電影：這一週有賣出票的共 ${b.list.length} 部。${sort === "tickets" ? "累計票數是上映以來賣出的票數。" : "平均票價是累計票房 ÷ 累計票數；特殊廳、演唱會轉播的票價較高。"}這是全台灣戲院的票房。資料來源：${b.source}。官方每週更新一次。` : boxOfficeFooter(b, by, selYears, wk.id),
        restTitle: rest.length ? `其他上映中｜沒有票房資料（${rest.length}）` : "",
        restFooter: "有場次、但這一週的票房資料裡還沒有的片：剛上映還沒統計到（官方票房通常慢一到兩週），或只在少數戲院放映。依今天放映的影城數排序。",
        restAll: rest.length,
        restNew,
        paged: by === "year"
      };
    }
    const boxOf = {};
    for (const x of b ? b.list : []) boxOf[communityKey(x.name)] ||= x;
    const pool = movies.filter((m) => !m.comingSoon).map((m) => ({ m, x: boxOf[communityKey(m.title)] || null, d: m.release || "" }));
    for (const p of pool) if (!p.d && p.x) p.d = p.x.release.slice(0, 10);
    const oldOf = new Map(pool.map((p) => [p.m, p.m.pre ? null : oldFilm(p.m.title, p.d)]));
    const shownD = (p) => {
      const o = oldOf.get(p.m);
      return o ? o.d : p.d;
    };
    const F = boxFacets(pool.map((p) => ({ g: gOf(p.m.title, p.d), c: p.x ? boxMainCountry(p.x.country) : "", i: p.x ? boxMainIssuer(p.x.issue) : "", ok: hit(p.m.title, p.m.en) })), picks);
    const land = F.c.sel, firm = F.i.sel, genSel = F.g.sel;
    const list = pool.filter((p) => (!land.length || !!p.x && land.indexOf(boxMainCountry(p.x.country)) >= 0) && (!firm.length || !!p.x && firm.indexOf(boxMainIssuer(p.x.issue)) >= 0) && hit(p.m.title, p.m.en));
    const none = (kind, note) => ({ kind, text: "–", tier: "none", ...note ? { note } : {} });
    const rated = (m) => {
      if (rate === "tmdb") {
        const tm = tmdbNow(m.title);
        return tm ? { tier: tmdbFew(tm.n) && fewLast ? 1 : 2, v: tm.s, hi: { kind: "tmdb", text: tm.s.toFixed(1), tier: tmdbTier(tm.s), ...tmdbFew(tm.n) ? { note: "評分人數少" } : {} } } : { tier: 0, v: 0, hi: none("tmdb") };
      }
      if (rate === "tomato") return m.tomato !== void 0 ? { tier: 2, v: m.tomato, hi: { kind: "tomato", text: `${m.tomato}%`, tier: tomatoTier(m.tomato, m.tomatoCert), note: tomatoLabel(m.tomato, m.tomatoCert) } } : { tier: 0, v: 0, hi: none("tomato") };
      if (rate === "popcorn") return m.popcorn !== void 0 ? { tier: 2, v: m.popcorn, hi: { kind: "popcorn", text: `${m.popcorn}%`, tier: popcornTier(m.popcorn, m.popcornCert), note: popcornLabel(m.popcorn, m.popcornCert) } } : { tier: 0, v: 0, hi: none("popcorn") };
      if (rate === "community") {
        const ck = dataKey(m.title, m.release), c = opt.community && opt.community[ck] ? fromDist(opt.community[ck], 0) : null;
        if (!c || !c.n) return { tier: 0, v: 0, hi: none("community", "還沒有人評分") };
        const few = c.n < COMMUNITY_MIN;
        return { tier: few && fewLast ? 1 : 2, v: c.avg, hi: { kind: "community", text: c.avg.toFixed(1), tier: ratingTier("imdb", c.avg), note: few ? `${c.n} 人・未滿 ${COMMUNITY_MIN}` : `${c.n} 人` } };
      }
      return m.score ? { tier: m.scoreFew && fewLast ? 1 : 2, v: m.score, hi: { kind: "imdb", text: m.score.toFixed(1), tier: ratingTier("imdb", m.score), ...m.scoreFew ? { note: "評分人數少" } : {} } } : { tier: 0, v: 0, hi: none("imdb") };
    };
    const thisYear = todayTPE().slice(0, 4);
    const weekAgo = new Date(Date.parse(todayTPE()) - 7 * 864e5).toISOString().slice(0, 10);
    const keyOf = (p) => sort === "date" ? { tier: shownD(p) ? 1 : 0, v: Number(shownD(p).replace(/-/g, "")) || 0, hi: shownD(p) ? { kind: "date", text: mdOf(shownD(p)), tier: "none", ...shownD(p).slice(0, 4) !== thisYear ? { note: shownD(p).slice(0, 4) } : shownD(p) >= weekAgo ? { note: "新片" } : {} } : none("date", "日期不明") } : sort === "rating" ? rated(p.m) : { tier: p.m.noShowToday ? 0 : 1, v: p.m.cinemaCount || 0, hi: p.m.cinemaCount ? { kind: "cinemas", text: String(p.m.cinemaCount), tier: "none", note: "間影城" } : none("cinemas", p.m.noShowToday ? "今天無場次" : "") };
    const listG = genSel.length ? list.filter((p) => gHit(gOf(p.m.title, p.d), genSel)) : list;
    const keyed = listG.map((p) => ({ p, k: keyOf(p), rank: null }));
    if (sort !== "date") keyed.slice().sort((a, c) => c.k.tier - a.k.tier || c.k.v - a.k.v).forEach((e, i) => {
      if (e.k.tier > 0) e.rank = i + 1;
    });
    keyed.sort((a, c) => c.k.tier - a.k.tier || (asc ? a.k.v - c.k.v : c.k.v - a.k.v));
    const entries = keyed.map(({ p, k: k2, rank }) => {
      const { m, x } = p, d = shownD(p), old = oldOf.get(m);
      const first = [m.noShowToday && (sort !== "cinemas" || !!m.cinemaCount) ? nextShow(m) || "今天無場次" : "", sort !== "date" ? dayShort(d) : "", old ? old.tag : "", m.pre ? PRE_LABEL : "", m.only || "", m.runtime ? `${m.runtime} 分鐘` : "", ratingShort(m.rating), m.cinemaCount && sort !== "cinemas" && !m.only ? `${m.cinemaCount} 間影城` : ""].filter(Boolean).join("｜");
      return { key: m.slug, rank, name: m.title, x, m, lines: [first, ""], light: false, hi: k2.hi };
    });
    const rateName = rates.find((r) => r.id === rate).label;
    const how = sort === "date" ? `依上映日期排序，${asc ? "最早上映的在前" : "新上映的在前"}；不知道日期的在最後` : sort === "rating" ? `依${rateName}排序，${asc ? "低到高" : "高到低"}；${rate === "imdb" ? fewLast ? "評分人數不到 500 人的分數不太準，排在後面，" : "評分人數不到 500 人的也照分數一起排（會標「評分人數少」），" : rate === "community" ? fewLast ? `未滿 ${COMMUNITY_MIN} 人的排在中間（在滿人數的和沒有評分的之間），` : `未滿 ${COMMUNITY_MIN} 人的也照分數一起排，` : ""}沒有這項評分的在最後` : `依今天放映的影城數排序，${asc ? "少到多" : "多到少"}；今天沒有場次、過幾天才有的在最後`;
    return {
      ...base,
      sorts: sortsAll,
      ...facetOut(F),
      everyone: pool.length,
      asOf: "",
      entries,
      rest: [],
      title: `上映中 ${entries.length} 部｜${sort === "date" ? asc ? "最早上映在前" : "最新上映在前" : sort === "rating" ? `${rateName}${asc ? "低到高" : "高到低"}` : `放映影城${asc ? "少到多" : "多到少"}`}` + boxCountryTag(land) + issuerTag(firm),
      footer: `${how}。場次資料來自場次通${b ? `；票房是全台灣戲院的票房，資料來源：${b.source}` : ""}。${land.length || firm.length ? "篩選出品國別、發行商時，只列得出票房資料裡有的片。" : ""}`,
      paged: false
    };
  }
  async function loadMovieBoard(opt) {
    const year = opt.scope === "year" || opt.sort === "year";
    const needCommunity = opt.sort === "rating" && opt.rate === "community";
    const needYearRatings = year && opt.sort === "rating" && opt.rate !== "community";
    const [b, all, community, yearRatings, meta, genreOver] = await Promise.all([
      loadBoxFor(year ? "year" : "now", opt.sort || "week", opt.week || "").catch(() => null),
      loadMovies().catch(() => []),
      needCommunity ? loadCommunitySummary() : Promise.resolve(null),
      // 現正上映／票房也讀年度總表當類別來源（上映中那份 meta 沒有的片它可能有）：手機上記過就很快，太慢（1.5 秒）就先不等
      needYearRatings || opt.scope === "year" ? loadYearRatings() : yearRatingsLatest ? Promise.resolve(yearRatingsLatest) : Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]),
      loadMeta().catch(() => null),
      // 上映中那份資料也是類別來源（檔案小；歷年電影裡還在上映的片，電影頁就是用它）
      loadGenreOver().catch(() => null)
    ]);
    if (!b && !all.length) throw new Error("讀不到電影清單，請稍後再試");
    return movieBoard(b, all, { ...opt, community, yearRatings, meta, genreOver });
  }
  var UPCOMING_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/upcoming.json";
  var upcomingMem = null;
  var upcomingTw = {};
  var twOk = (o) => {
    const out = {};
    if (o && typeof o === "object") {
      for (const [k, v] of Object.entries(o)) if (/^\d+$/.test(k) && typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) out[k] = v;
    }
    return out;
  };
  async function twDayOfTmdb(tm) {
    await loadUpcoming().catch(() => null);
    const d = tm > 0 ? upcomingTw[String(tm)] || "" : "";
    return d && d > addDays(todayTPE(), -7) ? d : "";
  }
  function upcomingJoin(films, more) {
    const keys = new Set(films.map((f) => communityKey(f.title))), tms = new Set(films.map((f) => f.tm).filter(Boolean)), tts = new Set(films.map((f) => f.tt).filter(Boolean));
    const out = films.slice();
    for (const m of Array.isArray(more) ? more : []) {
      if (!m || typeof m.title !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(m.release || "") || !(Number(m.tm) > 0)) continue;
      const k = communityKey(m.title);
      if (keys.has(k) || tms.has(m.tm) || m.tt && tts.has(m.tt)) continue;
      keys.add(k);
      tms.add(m.tm);
      out.push({ ...m, src: "tmdb", rating: m.rating || "", runtime: Number(m.runtime) || 0, en: m.en || "", poster: m.poster || "", url: m.url || "", .../^tt\d+$/.test(m.tt || "") ? {} : { tt: void 0 } });
    }
    return out.sort((a, b) => a.release.localeCompare(b.release));
  }
  var upcomingRecent = [];
  async function loadRecentReleases() {
    await loadUpcoming().catch(() => null);
    return upcomingRecent;
  }
  var recentOk = (a) => (Array.isArray(a) ? a : []).filter((f) => f && typeof f.title === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f.release || "")).map((f) => ({ title: f.title, release: f.release }));
  var upcomingStale = false;
  function forceUpcoming() {
    upcomingStale = true;
    upcomingMem = null;
  }
  function loadUpcoming() {
    if (upcomingMem && Date.now() - upcomingMem.at < 18e5) return upcomingMem.job;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("upcoming.json") || "null");
      } catch (_) {
      }
      let films = disk && Array.isArray(disk.films) ? disk.films : [];
      upcomingRecent = recentOk(disk && disk.recent);
      upcomingTw = twOk(disk && disk.tw);
      const held = disk && Array.isArray(disk.films) ? disk : null;
      const stale = upcomingStale;
      upcomingStale = false;
      if (!disk || stale || Date.now() - keptAt("upcoming.json", disk.at) > 6 * 36e5) {
        try {
          const same = !!held && await dataSame("upcoming.json", "upcoming.json", held.at, 6 * 36e5);
          const r = same ? null : await dataGet(UPCOMING_URL + "?t=" + Math.floor(Date.now() / 36e5), held);
          const kept = !!r && !!held && r.status === 200 && !!r.v && r.v === heldVer("upcoming.json", held.at);
          if (kept) dataKeep("upcoming.json", "upcoming.json", held.at, r.v, 6 * 36e5);
          const d = r && !kept && r.status === 200 ? JSON.parse(r.body) : null;
          if (r && d && Array.isArray(d.films)) {
            films = d.films.filter((f) => f && typeof f.title === "string" && /^\d{4}-\d{2}-\d{2}$/.test(f.release || ""));
            const tm = d.tmdb && typeof d.tmdb === "object" ? d.tmdb : {};
            for (const f of films) {
              const code = (String(f.url || "").match(/\/(f[a-z]{3}\d{7,8})\//) || [])[1] || "";
              const tt = code && tm[code] ? String(tm[code].tt || "") : "";
              if (/^tt\d+$/.test(tt)) f.tt = tt;
            }
            films = upcomingJoin(films, d.more);
            upcomingRecent = recentOk(d.recent);
            upcomingTw = twOk(d.tw);
            const now = Date.now();
            cacheSet("upcoming.json", JSON.stringify({ at: now, films, recent: upcomingRecent, tw: upcomingTw }));
            dataNote("upcoming.json", now, r.v);
          }
        } catch (_) {
        }
      }
      for (const f of films) if (/^https:\/\/image\.tmdb\.org\//.test(f.poster || "")) yearPosterSeen[normTitle(f.title)] ||= f.poster;
      return films;
    })();
    upcomingMem = { at: Date.now(), job };
    return job;
  }
  function soonBoard(movies, upcoming, query, opt = {}) {
    const k = (query || "").trim().toLowerCase();
    const hit = (name, en) => !k || `${name} ${en || ""}`.toLowerCase().includes(k);
    const today = todayTPE();
    const upOf = {};
    for (const u of upcoming) upOf[communityKey(u.title)] ||= u;
    const known = {};
    for (const m of movies) known[communityKey(m.title)] = true;
    let rows = [];
    for (const m of movies) {
      if (!m.comingSoon || !hit(m.title, m.en)) continue;
      const u = upOf[communityKey(m.title)];
      const release = m.release || (u ? u.release : "");
      const mm = release && !m.release ? { ...m, release } : m;
      const [a, b] = movieLines(mm);
      rows.push({ key: m.slug, title: m.title, m, u: null, lines: [[a, "可查場次"].filter(Boolean).join("｜"), b], release });
    }
    for (const u of upcoming) {
      if (known[communityKey(u.title)] || u.release <= today || !hit(u.title, u.en)) continue;
      rows.push({ key: "u|" + u.title + "|" + u.release, title: u.title, m: null, u, lines: [[`${mdY(u.release)} ${u.approx ? "當週" : ""}上映`, u.runtime ? `${u.runtime} 分鐘` : "", ratingShort(u.rating), "尚未開放場次"].filter(Boolean).join("｜"), u.en || ""], release: u.release });
    }
    rows.sort((a, b) => (a.release || "9999").localeCompare(b.release || "9999"));
    const in2w = addDays(today, 14), thisYear = today.slice(0, 4);
    const whenOK = (r, w) => !w || (w === "2w" ? !!r.release && r.release <= in2w : w === "none" ? !r.release : (r.release || "").slice(0, 7) === w);
    const stateOK = (r, s) => !s || (s === "open" ? !!r.m : !r.m);
    const months = Array.from(new Set(rows.map((r) => (r.release || "").slice(0, 7)).filter(Boolean))).sort();
    const whenIds = ["", "2w", ...months, ...rows.some((r) => !r.release) ? ["none"] : []];
    const whenName = (w) => !w ? "全部" : w === "2w" ? "兩週內" : w === "none" ? "日期未定" : `${w.slice(0, 4) === thisYear ? "" : w.slice(0, 4) + " 年 "}${Number(w.slice(5, 7))} 月`;
    const when = whenIds.indexOf(opt.when || "") >= 0 ? opt.when || "" : "";
    const state = opt.state === "open" || opt.state === "wait" ? opt.state : "";
    const stateName = (s) => !s ? "全部" : s === "open" ? "可查場次" : "尚未開放場次";
    const whens = whenIds.map((w) => ({ id: w, label: whenName(w), count: rows.filter((r) => whenOK(r, w) && stateOK(r, state)).length }));
    const states = ["", "open", "wait"].map((s) => ({ id: s, label: stateName(s), count: rows.filter((r) => whenOK(r, when) && stateOK(r, s)).length }));
    rows = rows.filter((r) => whenOK(r, when) && stateOK(r, state));
    const open = rows.filter((r) => r.m).length;
    return {
      whens,
      when,
      whenLabel: whenName(when),
      states,
      state,
      stateLabel: stateName(state),
      total: rows.length,
      open,
      groups: soonGroups(rows).map((g) => ({ title: g.title, items: g.items.map(({ release: _r, ...e }) => e) })),
      footer: `標「可查場次」的已經可以找場次（資料來自場次通）；標「尚未開放場次」的是之後要上映、影城還沒排場次的片${upcoming.length ? "（片單與上映日期來自開眼電影網和 TMDB，日期可能再調整）" : ""}。`
    };
  }
  var weekStart = (today = todayTPE()) => addDays(today, -(((/* @__PURE__ */ new Date(today + "T00:00:00Z")).getUTCDay() + 6) % 7));
  function weekFilms(movies, upcoming, today = todayTPE(), recent = [], next = false) {
    const from = addDays(weekStart(today), next ? 7 : 0), to = addDays(from, 6);
    const inWeek = (r) => !!r && r >= from && r <= to;
    const upOf = {};
    for (const u of upcoming) upOf[communityKey(u.title)] ||= u;
    const recOf = {};
    for (const r of recent) recOf[communityKey(r.title)] ||= r.release;
    const seen = {}, out = [];
    for (const m of movies) {
      const k = communityKey(m.title), u = upOf[k];
      seen[k] = true;
      const release = m.release || (u && (m.comingSoon || !u.approx && u.release <= today) ? u.release : "") || recOf[k] || "";
      if (!inWeek(release) || comboIs(m.title)) continue;
      out.push({ key: "m|" + m.slug, title: m.title, release, approx: false, m, u: null, rating: m.rating || "", runtime: m.runtime || 0 });
    }
    for (const u of upcoming) {
      const k = communityKey(u.title);
      if (seen[k] || !inWeek(u.release) || u.release <= today || comboIs(u.title) || u.src === "tmdb") continue;
      seen[k] = true;
      out.push({ key: "u|" + u.title + "|" + u.release, title: u.title, release: u.release, approx: !!u.approx, m: null, u, rating: u.rating || "", runtime: u.runtime || 0 });
    }
    return out.sort((a, b) => (next ? a.release.localeCompare(b.release) : b.release.localeCompare(a.release)) || (b.m ? b.m.cinemaCount || 0 : -1) - (a.m ? a.m.cinemaCount || 0 : -1));
  }
  function weekRail(movies, upcoming, today = todayTPE(), recent = []) {
    const now = weekFilms(movies, upcoming, today, recent);
    if (now.some((w) => w.release >= today)) return now;
    const next = weekFilms(movies, upcoming, today, recent, true);
    return next.length ? next : now;
  }
  var isNextWeek = (release, today = todayTPE()) => release >= addDays(weekStart(today), 7);
  var weekRailTitle = (rows, today = todayTPE()) => rows.length && isNextWeek(rows[0].release, today) ? "下週新片" : "本週新片";
  async function loadWeekFilms() {
    const [movies, upcoming, recent] = await Promise.all([loadMovies(), loadUpcoming().catch(() => []), loadRecentReleases()]);
    return weekRail(movies.filter((m) => !isAudio(m.title)), upcoming, todayTPE(), recent);
  }
  function hotFilms(movies, max = 20) {
    return movies.filter((m) => !m.comingSoon && !m.pre && !m.noShowToday && (m.cinemaCount || 0) > 0 && !comboIs(m.title)).sort((a, b) => (b.cinemaCount || 0) - (a.cinemaCount || 0)).slice(0, max).map((m) => ({ key: "m|" + m.slug, title: m.title, release: m.release || "", approx: false, m, u: null, rating: m.rating || "", runtime: m.runtime || 0 }));
  }
  var otherTitles = (m) => [...m.alts || [], ...chainAlts[m.slug] || []].map((t) => t.replace(CHAIN_SLUG, ""));
  var CN_NUM = { "〇": "0", 零: "0", 一: "1", 二: "2", 三: "3", 四: "4", 五: "5", 六: "6", 七: "7", 八: "8", 九: "9" };
  var searchKey = (s) => {
    let t = String(s || "");
    try {
      t = t.normalize("NFKC");
    } catch (_) {
    }
    return t.toLowerCase().replace(/臺/g, "台").replace(/[〇零一二三四五六七八九]/g, (c) => CN_NUM[c]).replace(/[\s:：．.。・·,，、!！?？'"「」《》()（）\-—_]/g, "");
  };
  async function globalSearch(query, cinemas) {
    const terms = String(query || "").split(/\s+/).map(searchKey).filter(Boolean);
    const whole = terms.join("");
    const out = { cinemas: [], now: [], soon: [], year: [], fest: [], best: [], loose: false };
    if (!terms.length) return out;
    const [movies, upcoming, box, fests] = await Promise.all([
      loadMovies().catch(() => []),
      loadUpcoming().catch(() => []),
      loadBoxOfficeFull().catch(() => null),
      loadFestivals().catch(() => []),
      loadYearRatings().catch(() => null)
      // 裡面有每部片的首映年：結果要標「重映」
    ]);
    const allFests = [...fests];
    const thisYear = Number(todayTPE().slice(0, 4));
    const older = await Promise.all(festivalYears().filter((y) => !fests.some((f) => Number(f.start.slice(0, 4)) === y) && y !== thisYear).map((y) => loadFestivals(y).catch(() => [])));
    for (const list of older) for (const f of list) if (!allFests.some((x) => x.id === f.id)) allFests.push(f);
    allFests.sort((a, b) => b.start.localeCompare(a.start));
    const cand = (v, name, ...more) => ({ v, name: searchKey(name), hay: searchKey([name, ...more].filter(Boolean).join(" ")) });
    const shown = {};
    for (const m of movies) shown[communityKey(m.title)] = true;
    const soonKeys = new Set(upcoming.filter((u) => u.release > todayTPE()).map((u) => communityKey(u.title)));
    const seen = {};
    const years = box && box.years || {};
    const yearCands = [];
    for (const y of Object.keys(years).sort().reverse()) {
      for (const x of years[y]) {
        const key = communityKey(x.name), id = `${key}|${String(x.release || "").slice(0, 4)}`;
        if (shown[key] || seen[id] || soonKeys.has(key) && boxStatus(x) === "soon") continue;
        seen[id] = true;
        yearCands.push(cand(x, x.name, String(x.release || "").slice(0, 4), boxMainCountry(x.country)));
      }
    }
    yearCands.sort((a, c) => String(c.v.release || "").localeCompare(String(a.v.release || "")));
    const pools = {
      cinemas: cinemas.map((c) => cand(c, c.name, c.city, c.district, c.id, c.aliases)),
      now: movies.filter((m) => !m.comingSoon).map((m) => cand(m, m.title, m.en, (m.release || "").slice(0, 4), ...otherTitles(m))),
      soon: soonBoard(movies, upcoming, "").groups.flatMap((g) => g.items).map((e) => cand(e, e.title, e.m ? e.m.en : e.u ? e.u.en : "", ((e.m ? e.m.release : e.u ? e.u.release : "") || "").slice(0, 4), ...e.m ? otherTitles(e.m) : [])),
      year: yearCands,
      fest: allFests.flatMap((f) => (f.films || []).map((film) => cand({ f, film }, film.title, f.name, f.start.slice(0, 4))))
    };
    const score = (c) => {
      if (!terms.every((t) => c.hay.includes(t))) return 0;
      return c.name === whole ? 3 : c.name.startsWith(whole) || c.name.startsWith(terms[0]) ? 2 : 1;
    };
    const chars = Array.from(new Set(Array.from(whole)));
    const looseScore = (c) => {
      if (chars.length < 2) return 0;
      const n = chars.filter((ch) => c.name.includes(ch)).length;
      return n >= Math.ceil(chars.length * 0.8) ? n : 0;
    };
    const pick = (pool, fn, max = Infinity) => pool.map((c, i) => ({ v: c.v, s: fn(c), i })).filter((r) => r.s > 0).sort((p, q) => q.s - p.s || p.i - q.i).slice(0, max);
    let got = { cinemas: pick(pools.cinemas, score), now: pick(pools.now, score), soon: pick(pools.soon, score), year: pick(pools.year, score), fest: pick(pools.fest, score) };
    if (!(got.cinemas.length + got.now.length + got.soon.length + got.year.length + got.fest.length)) {
      out.loose = true;
      got = { cinemas: pick(pools.cinemas, looseScore, 5), now: pick(pools.now, looseScore, 8), soon: pick(pools.soon, looseScore, 8), year: pick(pools.year, looseScore, 12), fest: pick(pools.fest, looseScore, 8) };
    }
    out.cinemas = got.cinemas.map((r) => r.v);
    out.now = got.now.map((r) => r.v);
    out.soon = got.soon.map((r) => r.v);
    out.year = got.year.map((r) => r.v);
    out.fest = got.fest.map((r) => r.v);
    if (!out.loose) {
      const best = [
        ...got.now.filter((r) => r.s === 3).map((r) => ({ kind: "now", m: r.v })),
        ...got.soon.filter((r) => r.s === 3).map((r) => ({ kind: "soon", e: r.v })),
        ...got.cinemas.filter((r) => r.s === 3).map((r) => ({ kind: "cinema", c: r.v })),
        ...got.year.filter((r) => r.s === 3).map((r) => ({ kind: "year", x: r.v })),
        ...got.fest.filter((r) => r.s === 3).map((r) => ({ kind: "fest", f: r.v.f, film: r.v.film }))
      ];
      out.best = best.slice(0, 3);
    }
    return out;
  }
  async function loadSoonBoard(query, opt = {}) {
    const [movies, upcoming] = await Promise.all([loadMovies(), loadUpcoming().catch(() => [])]);
    return soonBoard(movies, upcoming, query, opt);
  }
  var YEAR_RATINGS_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/ratings-years.json";
  var GENRE_NONE = "無類別";
  var GENRE_INTERACTIVE = 1;
  var GENRES = {
    [GENRE_INTERACTIVE]: "互動式電影",
    28: "動作",
    12: "冒險",
    16: "動畫",
    35: "喜劇",
    80: "犯罪",
    99: "紀錄片",
    18: "劇情",
    10751: "家庭",
    14: "奇幻",
    36: "歷史",
    27: "恐怖",
    10402: "音樂",
    9648: "懸疑",
    10749: "愛情",
    878: "科幻",
    10770: "電視電影",
    53: "驚悚",
    10752: "戰爭",
    37: "西部"
  };
  var GENRE_LIST = Object.keys(GENRES).map((c) => ({ code: Number(c), label: GENRES[Number(c)] }));
  var genreFirst = (g) => g.indexOf(GENRE_INTERACTIVE) > 0 ? [GENRE_INTERACTIVE, ...g.filter((n) => n !== GENRE_INTERACTIVE)] : g;
  var genreNames = (g) => Array.isArray(g) ? genreFirst(g).map((n) => GENRES[n]).filter(Boolean).slice(0, 3) : [];
  async function movieGenres(title, release) {
    return genreNames(await movieGenreCodes(title, release));
  }
  async function movieGenreCodes(title, release) {
    if (isTv(title)) return [];
    title = filmTitle(title);
    const ov = (await loadGenreOver().catch(() => ({})))[overKeyOf(title, release)];
    if (ov && ov.length) return ov;
    const yr = yearRatingsLatest || await loadYearRatings().catch(() => null);
    if (yr && release && /\d{4}/.test(release)) {
      const rec = yr.ratings[yearRatingKey(title, release)];
      if (rec && rec.g) return rec.g;
    }
    const me = await metaOf(title, release);
    if (me && me.g && me.g.length) return me.g;
    const oi = officialIdents[communityKey(title)];
    if (oi && oi.g) return oi.g;
    const cf = catalogHit(title, release);
    return cf ? cf.g : [];
  }
  var yearRatingKey = (name, release) => `${normTitle(name)}|${String(release || "").slice(0, 4)}`;
  var yearRatingsMem = null;
  function loadYearRatings(hurry = false) {
    if (!hurry && yearRatingsMem && Date.now() - yearRatingsMem.at < 18e5) return yearRatingsMem.job;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("ratings-years3.json") || "null");
      } catch (_) {
      }
      if (!hurry && disk && disk.data && Date.now() - keptAt("ratings-years3.json", disk.at) < 6 * 36e5) return disk.data;
      try {
        if (disk && disk.data && await dataSame("ratings-years.json", "ratings-years3.json", disk.at, 6 * 36e5)) return disk.data;
        const r = await dataGet(YEAR_RATINGS_URL + "?t=" + Math.floor(Date.now() / 18e5), disk);
        if (disk && disk.data && r.status === 200 && r.v && r.v === heldVer("ratings-years3.json", disk.at)) {
          dataKeep("ratings-years.json", "ratings-years3.json", disk.at, r.v, 6 * 36e5);
          return disk.data;
        }
        const d = r.status === 200 ? JSON.parse(r.body) : null;
        if (d && d.ratings && typeof d.ratings === "object") {
          const miss = {};
          for (const mk of Object.keys(d.miss || {})) miss[mk] = 1;
          const data = { total: Number(d.total) || 0, missed: Object.keys(miss).length, ratings: d.ratings, miss };
          const now = Date.now();
          try {
            cacheSet("ratings-years3.json", JSON.stringify({ at: now, data }));
            dataNote("ratings-years3.json", now, r.v);
          } catch (_) {
          }
          return data;
        }
      } catch (_) {
      }
      return disk && disk.data ? disk.data : null;
    })().then((d) => {
      if (d) {
        for (const k of Object.keys(d.ratings)) if (isMono(k)) {
          const { i: _i, v: _v, t: _t, p: _p, m: _m, mn: _n, u: _u, ...keep } = d.ratings[k];
          d.ratings[k] = keep;
        }
        yearRatingsLatest = d;
      }
      return d;
    });
    yearRatingsMem = { at: Date.now(), job };
    return job;
  }
  var introHurry = {};
  var introMem = {};
  var introRetry = (year) => {
    void delay(6e4).then(() => {
      delete introMem[year];
    });
    return {};
  };
  function loadIntro(name, release) {
    const none = { intro: "", director: "", cast: "" };
    const year = String(release || "").slice(0, 4);
    if (!/^20\d{2}$/.test(year)) return Promise.resolve(none);
    const job = introMem[year] ||= (async () => {
      const file = `intro-${year}.json`;
      let disk = null;
      try {
        const c = JSON.parse(cacheGet(file) || "null");
        if (c && c.data && typeof c.data === "object") disk = c;
      } catch (_) {
      }
      const hurry = !!introHurry[year];
      delete introHurry[year];
      if (!hurry && disk && Date.now() - keptAt(file, disk.at) < 24 * 36e5) return disk.data;
      if (disk && await dataSame(file, file, disk.at, 24 * 36e5).catch(() => false)) return disk.data;
      const r = await dataGet(`https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/${file}?t=${Math.floor(Date.now() / 36e5)}`, disk).catch((e) => {
        if (disk && netDown()) return null;
        throw e;
      });
      if (!r) {
        delete introMem[year];
        return disk.data;
      }
      if (disk && r.status === 200 && r.v && r.v === heldVer(file, disk.at)) {
        dataKeep(file, file, disk.at, r.v, 24 * 36e5);
        return disk.data;
      }
      const d = r.status === 200 ? JSON.parse(r.body) : null;
      if (!d || typeof d !== "object") return introRetry(year);
      const now = Date.now();
      try {
        cacheSet(file, JSON.stringify({ at: now, data: d }));
        dataNote(file, now, r.v);
      } catch (_) {
      }
      return d;
    })().catch(() => introRetry(year));
    return job.then((m) => {
      const v = m[yearRatingKey(name, release)];
      if (!v) return none;
      return typeof v === "string" ? { ...none, intro: v } : { intro: String(v.t || ""), ...v.t && v.l ? { lang: String(v.l) } : {}, director: String(v.d || ""), cast: String(v.c || ""), producer: String(v.pr || ""), writer: String(v.w || ""), ...Array.isArray(v.i) ? { ids: v.i } : {}, ...v.o ? { orig: String(v.o) } : {} };
    });
  }
  var CATCH_MS = 5 * 6e4;
  var catchAt = {};
  var catchAsk = (file) => {
    const now = Date.now();
    if (now - (catchAt[file] || 0) < CATCH_MS) return false;
    catchAt[file] = now;
    return true;
  };
  async function yearCatchUp(name, release) {
    const year = String(release || "").slice(0, 4), key = yearRatingKey(name, release);
    if (!/^20\d{2}$/.test(year)) return;
    await loadOverAll().catch(() => null);
    const io = identOverNow[overKeyOf(name, release)];
    if (!io || !/^tt\d+$/.test(io.id)) return;
    let yr = await loadYearRatings().catch(() => null);
    if (!yr) return;
    if ((yr.ratings[key] || {}).id !== io.id) {
      if (!catchAsk("ratings-years.json")) return;
      yr = await loadYearRatings(true).catch(() => null);
      if (!yr || (yr.ratings[key] || {}).id !== io.id) return;
      delete ratingsMem[key];
    }
    const file = `intro-${year}.json`;
    let at = 0;
    try {
      const c = JSON.parse(cacheGet(file) || "null");
      at = c && c.at ? keptAt(file, c.at) : 0;
    } catch (_) {
    }
    if (at && Date.now() - at > CATCH_MS && at < ((yr.ratings[key].a || 0) + 1) * 864e5 && catchAsk(file)) {
      introHurry[year] = 1;
      delete introMem[year];
    }
  }
  async function withYr(body) {
    const im = body.im;
    if (!im) return body;
    const yr = await Promise.race([loadYearRatings().catch(() => null), delay(3e3).then(() => null)]);
    if (!yr) return body;
    const m = String(body.m || ""), sub = m.match(/\|((?:19|20)\d\d)$/), ck = sub ? m.slice(0, sub.index) : m;
    const y = (sub ? Number(sub[1]) : 0) || Number(im.ry) || 0;
    const near = (v) => !y || !v || Math.abs(v - y) <= 1;
    if ((moviesCache || []).some((x) => !x.comingSoon && communityKey(x.title) === ck && near(Number(String(x.release || "").slice(0, 4))))) return { ...body, yr: false };
    const hit = (k) => {
      const i = k.lastIndexOf("|");
      return communityKey(k.slice(0, i)) === ck && near(Number(k.slice(i + 1)));
    };
    return { ...body, yr: Object.keys(yr.ratings).some((k) => hit(k) && yr.ratings[k].id !== im.id) || Object.keys(yr.miss || {}).some(hit) };
  }
  var SLOT = /〔((?:19|20)\d\d)〕$/;
  var favBase = (f) => communityKey(filmTitle(f.title));
  var favAt = (f) => f.key !== void 0 ? Number((/^k:.*\|(\d{4})$/.exec(f.fid || "") || [])[1]) || 0 : f.release === void 0 ? filmHints[favBase(f)] || 0 : Number(String(f.release || "").slice(0, 4)) || 0;
  var favFid = (f) => {
    if (f.fest) return "";
    if (/^tt\d+$/.test(f.fid || "")) return f.fid;
    if (!filmIxNow || isMono(f.title)) return "";
    const y = favAt(f), keys = [favBase(f), favPart(f.title).plain];
    for (const k of keys) {
      const r = filmIdKeyIn(filmIxNow, k, y);
      if (!/^tt\d+$/.test(r.fid) || r.multi && !y) continue;
      if (y && r.src === "片庫" && !(filmIxNow.by[k] || []).some((x) => x.fid === r.fid && Math.abs(x.year - y) <= 1)) continue;
      return r.fid;
    }
    return "";
  };
  var favYear = (f, id) => {
    if (f.y) return f.y;
    const l = [favBase(f), favPart(f.title).plain].flatMap((k) => filmIxNow && filmIxNow.by[k] || []).filter((x) => x.fid === id), p = l.find((x) => x.p), cf = catalogHit(f.title);
    return p && p.p || cf && cf.id === id && cf.y || Math.min(...l.map((x) => x.year).filter(Boolean), 9999) % 9999;
  };
  var favApart = (a, b) => {
    const p = favFid(a), q = favFid(b);
    if (!p || !q || p === q) return false;
    const m = favYear(a, p), n = favYear(b, q);
    return !!m && !!n && Math.abs(m - n) > 1;
  };
  var favParts = {};
  var favPart = (title) => favParts[title] ||= { mono: isMono(title), event: stripEventWords(title) !== title, plain: communityKey(stripEventWords(title)) };
  var favKeyOf = (m, id = favFid(m)) => {
    aliasSeed();
    const b = favBase(m);
    return m.key || id && aliasNow[id] || fwNow[b] || b;
  };
  var favSame = (m) => {
    const id = favFid(m), a = favPart(m.title), key = favKeyOf(m, id);
    return (f) => {
      if (f.fest || m.fest) return f.key === key;
      const b = favPart(f.title);
      if (a.mono !== b.mono) return false;
      const fid = favFid(f);
      if (id && fid && id === fid) return true;
      if (f.key === key) return !favApart(m, f);
      if (id && fid) return false;
      return (a.event || b.event) && a.plain === b.plain || SLOT.test(f.key) && f.key.replace(SLOT, "") === key;
    };
  };
  var favTwin = (list, f) => {
    if (f.fest || !(list || []).some((o) => o !== f && !o.fest && favBase(o) === favBase(f) && favApart(o, f))) return "";
    const y = favYear(f, favFid(f));
    return y ? `${y} 年的片` : "";
  };
  var favSplit = (list) => list.map((f) => {
    if (f.fest || SLOT.test(f.key) || !list.some((o) => o !== f && !o.fest && o.key.replace(SLOT, "") === f.key && favApart(o, f))) return f;
    const y = favYear(f, favFid(f));
    return y ? { ...f, key: `${f.key}〔${y}〕` } : f;
  });
  var favDrop = (list, m) => {
    const same = favSame(m), hit = list.filter(same), id = favFid(m);
    const keep = hit.find((f) => id && favFid(f) === id) || hit[0];
    return list.filter((f) => !hit.includes(f) || favApart(keep, f));
  };
  var favJoin = (...lists) => {
    const out = [], bare = (f) => f.key.replace(SLOT, "");
    for (const f of lists.flatMap((l) => l || [])) {
      const id = favFid(f);
      const i = out.findIndex((o) => o.key === f.key ? !favApart(o, f) : !o.fest && !f.fest && bare(o) === bare(f) && !!id && favFid(o) === id);
      if (i < 0) out.push(f);
      else if (f.pv && !out[i].pv && out[i].at === f.at) out[i] = { ...out[i], pv: 1 };
    }
    const seen = {};
    return favSplit(out).filter((f) => seen[f.key] ? false : seen[f.key] = true);
  };
  var filmIndexReady = () => !!filmIxNow;
  var favNamed = (s, title) => {
    const b = favBase({ title });
    return [...s.favMovies || [], ...s.watch || []].some((f) => !f.fest && favBase(f) === b);
  };
  var favSure = (m, f) => !!f.fest || !!m.fest || !!favFid(f) && favFid(f) === favFid(m);
  var favRelease = (f) => {
    const id = favFid(f), l = filmIxNow && filmIxNow.by[favBase(f)] || [];
    const y = id && l.some((x) => x.fid !== id) ? Math.max(0, ...l.filter((x) => x.fid === id && x.src !== "片庫").map((x) => x.year)) || favYear(f, id) : 0;
    return y ? `${y}-01-01` : void 0;
  };
  var LIST_MAX = 30;
  var LIST_FILMS = 100;
  var listFav = (f) => ({ key: f.k, title: f.t, at: 0, ...f.i && /^tt\d+$/.test(f.i) ? { fid: f.i } : f.y ? { fid: `k:${favBase({ title: f.t })}|${f.y}` } : {}, ...f.y ? { y: f.y } : {} });
  function listFilmInfo(f) {
    const fav = listFav(f), tt = /^tt\d+$/.test(f.i || "") ? f.i : "";
    if (tt) return { y: favYear(fav, tt), release: favRelease(fav), ok: true };
    const cf = catalogHit(f.t), same = filmIxNow && filmIxNow.by[favBase(fav)] || [];
    if (f.i && cf && `tm${cf.tmdb}` === f.i) return { y: cf.y || 0, ok: true };
    if (f.y) return { y: f.y, release: `${f.y}-01-01`, ok: true };
    return { y: 0, ok: new Set(same.map((x) => x.fid)).size < 2 };
  }
  var loadQuickDeck = () => loadServed("deck", QUICK_URL, 24 * 30, (d) => Array.isArray(d.films) && d.films.length > 0).catch(() => null);
  async function listFilmOf(title, release, fid) {
    await dataReady();
    const rel = release || releaseOf(title) || void 0, k = dataKey(title, rel);
    const i = /^(tt|tm)\d+$/.test(fid || "") ? fid : isMono(title) ? "" : await fidForKey(k).catch(() => "");
    const y = Number(String(rel || "").slice(0, 4)) || 0;
    return { k, t: title, .../^(tt|tm)\d+$/.test(i) ? { i } : y ? { y } : {} };
  }
  function favFill(s) {
    if (!filmIxNow) return false;
    let hit = false;
    for (const f of [...s.favMovies || [], ...s.watch || []]) {
      if (f.fest || f.y || !/^tt\d+$/.test(f.fid || "")) continue;
      const y = favYear(f, f.fid);
      if (y) {
        f.y = y;
        hit = true;
      }
    }
    if (hit) platform().saveSettingsJSON(JSON.stringify(s, null, 1));
    return hit;
  }
  var favUniq = (list) => {
    const out = [];
    for (const f of list || []) {
      const same = favSame(f);
      if (!out.some(same)) out.push(f);
    }
    return out;
  };
  var isFavMovie = (s, m) => {
    favFix(s);
    return (s.favMovies || []).some(favSame(typeof m === "string" ? { title: m } : m));
  };
  var FAV_MAX = 200;
  function toggleFavMovie(s, m, pv = false) {
    favFix(s);
    const list = s.favMovies || [];
    if (list.some(favSame(m))) {
      s.favMovies = favDrop(list, m);
      return false;
    }
    s.favMovies = favSplit([{ ...favNew(m), ...pv ? { pv: 1 } : {} }, ...list]).slice(0, FAV_MAX);
    return true;
  }
  var favNew = (m) => {
    const id = favFid(m), at = favAt(m), y = id ? favYear(m, id) : 0, fid = m.fest ? "" : id || (at ? `k:${favBase(m)}|${at}` : "");
    return { key: favKeyOf({ ...m, key: void 0 }, id), title: m.title, ...m.en ? { en: m.en } : {}, ...m.poster && /^https:/.test(m.poster) ? { poster: m.poster } : {}, ...m.fest ? { fest: m.fest } : {}, ...fid ? { fid } : {}, ...y ? { y } : {}, at: Date.now() };
  };
  var WATCH_MAX = 300;
  var watchSlim = (f) => ({ key: f.key, title: f.title, ...f.fest ? { fest: f.fest } : {}, ...f.fid ? { fid: f.fid } : {}, ...f.y ? { y: f.y } : {}, ...f.pv ? { pv: 1 } : {}, at: f.at });
  var isWatch = (s, m) => (s.watch || []).some(favSame(typeof m === "string" ? { title: m } : m));
  function toggleWatch(s, m) {
    const list = s.watch || [];
    if (list.some(favSame(m))) {
      s.watch = favDrop(list, m);
      return false;
    }
    s.watch = favSplit([favNew(m), ...list]).slice(0, WATCH_MAX);
    return true;
  }
  var idApart = (ix, fav, title, release) => {
    if (fav.fest || !/^tt\d+$/.test(fav.fid || "")) return false;
    const r = filmIdIn(ix, title, release || void 0);
    return !!r.src && /^tt\d+$/.test(r.fid) && r.fid !== fav.fid;
  };
  function favOther(_ix, fav, title, release) {
    return !fav.fest && favApart(fav, { title, release: release || "" });
  }
  async function favMovieRows(s, keepFest = false) {
    await dataReady();
    favFix(s);
    const favs = s.favMovies || [];
    if (!favs.length) return [];
    const festIds = Array.from(new Set(favs.map((f) => f.fest ? f.fest.id : "").filter(Boolean)));
    const [moviesAll, upcoming, box, ...fests] = await Promise.all([
      loadMovies().catch(() => []),
      loadUpcoming().catch(() => []),
      loadBoxOffice().catch(() => null),
      ...festIds.map((id) => festivalFind(id).catch(() => null))
    ]);
    const today = todayTPE();
    const known = favs.some((f) => !f.fest && /^tt\d+$/.test(f.fid || "")) ? await Promise.race([loadFilmIndex(), delay(1500).then(() => null)]).catch(() => null) : null;
    const ix = known ? known.ix : null, allYears = known ? known.years : [];
    const byFid = (list, fav, title, release) => {
      if (!ix || fav.fest || !/^tt\d+$/.test(fav.fid || "")) return void 0;
      return list.find((x) => {
        const r = filmIdIn(ix, title(x), release(x));
        return !!r.src && r.fid === fav.fid;
      });
    };
    let festHit = false;
    for (const f of favs) if (!f.fest && !festHit && await festivalMaybe(f.key)) festHit = true;
    const festNow = festHit ? await loadFestivals().catch(() => []) : [];
    const festByKey = (fav) => {
      if (fav.fest) return null;
      let best = null;
      for (const f of festNow) {
        const film = f.films.find((x) => communityKey(x.title) === fav.key);
        if (film && (!best || f.start > best.f.start)) best = { f, film };
      }
      return best;
    };
    const festOf = (fav) => {
      const f = fav.fest ? fests[festIds.indexOf(fav.fest.id)] : null;
      const film = f ? f.films.find((x) => x.id === fav.fest.film) || f.films.find((x) => communityKey(x.title) === fav.key) : null;
      return f && film ? { f, film } : festByKey(fav);
    };
    const isPast = (fav, x) => !!x && festivalState(x.f) === "past" && !(keepFest && fav.fest);
    const full = favs.some((fav) => isPast(fav, festOf(fav))) ? (await Promise.all([loadBoxOfficeFull().catch(() => null), loadFestLog()]))[0] : null;
    const oldBox = full && full.years ? Object.keys(full.years).sort().reverse().flatMap((y) => full.years[y]) : [];
    const plainOf = (fav) => !fav.fest && favPart(fav.title).event ? favPart(fav.title).plain : "";
    const movies = moviesAll.slice().sort((a, b) => Number(isAudio(a.title)) - Number(isAudio(b.title)));
    const soonNames = new Set(upcoming.filter((x) => x.release > today).map((x) => communityKey(x.title)));
    await catalogKnow(favs.filter((f) => !f.fest && soonNames.has(f.key)).map((f) => f.title)).catch(() => void 0);
    const soonSame = (fav, x) => {
      if (/^tt\d+$/.test(fav.fid || "") && x.tt && x.tt !== fav.fid) return false;
      const cf = catalogHit(fav.title);
      if (!cf || x.tm && cf.tmdb === x.tm) return true;
      if (cf.id && x.tt) return cf.id === x.tt;
      return !(x.y && cf.y && Math.abs(x.y - cf.y) > 1);
    };
    const named = (fav) => movies.find((x) => communityKey(x.title) === fav.key);
    if (ix) await catalogKnow(favs.filter((f) => {
      const x = named(f);
      return !!x && idApart(ix, f, x.title, x.release);
    }).map((f) => f.title)).catch(() => void 0);
    const other = (fav, title, release) => !!ix && favOther(ix, fav, title, release);
    const rows = favs.map((fav) => {
      const hit = named(fav), taken = !!hit && other(fav, hit.title, hit.release);
      const m = byFid(movies, fav, (x2) => x2.title, (x2) => x2.release || void 0) || (taken ? void 0 : hit) || (plainOf(fav) ? movies.find((x2) => favPart(x2.title).plain === plainOf(fav) && isMono(x2.title) === isMono(fav.title)) : void 0);
      if (m) return { fav, kind: "movie", target: { kind: "movie", m }, line: m.comingSoon ? [m.release ? `${mdY(m.release)} 上映` : "即將上映", "可查場次"].join("｜") : [m.pre && m.release ? `${mdY(m.release)} 上映｜${PRE_LABEL}${m.noShowToday ? "｜今天無場次" : ""}` : nextShow(m) || (m.noShowToday ? "上映中｜今天無場次" : "上映中"), m.cinemaCount ? `${m.cinemaCount} 間影城` : ""].filter(Boolean).join("｜") };
      const fk = festOf(fav);
      if (fk && !isPast(fav, fk)) return { fav, kind: "fest", target: { kind: "fest", f: fk.f, film: fk.film }, line: `${fk.f.name}（${festivalStateLabel(fk.f)}）` };
      const u = byFid(upcoming.filter((x2) => x2.release > today), fav, (x2) => x2.title, (x2) => x2.release) || upcoming.find((x2) => communityKey(x2.title) === fav.key && x2.release > today && soonSame(fav, x2) && !other(fav, x2.title, x2.release)) || (plainOf(fav) ? upcoming.find((x2) => communityKey(x2.title) === plainOf(fav) && x2.release > today) : void 0);
      if (u) return { fav, kind: "soon", target: { kind: "soon", u }, line: `${mdY(u.release)} ${u.approx ? "當週" : ""}上映｜尚未開放場次` };
      const x = (box ? byFid(box.list, fav, (b) => b.name, (b) => b.release || void 0) || box.list.find((b) => communityKey(b.name) === fav.key && !other(fav, b.name, b.release) && (!fk || festHits(b.name, b.release || void 0).length > 0)) || null : null) || (taken || SLOT.test(fav.key) || favTwin(favs, fav) ? byFid(allYears, fav, (b) => b.name, (b) => b.release || void 0) || null : null) || (fk ? byFid(oldBox, fav, (b) => b.name, (b) => b.release || void 0) || oldBox.find((b) => communityKey(b.name) === fav.key && festHits(b.name, b.release || void 0).length > 0) || null : null);
      if (x) return { fav, kind: "box", target: { kind: "box", x }, line: `目前沒有場次｜累計票房 ${money(x.total)}` };
      if (fk) return { fav, kind: "fest", target: { kind: "fest", f: fk.f, film: fk.film }, line: `${fk.f.name}（${festivalStateLabel(fk.f)}）` };
      return { fav, kind: "none", target: { kind: "none" }, line: fav.fest ? `${fav.fest.name}｜目前沒有場次` : "目前沒有場次（可能已下檔）" };
    });
    const order = { movie: 0, soon: 1, fest: 2, box: 3, none: 4 };
    rows.sort((a, b) => order[a.kind] - order[b.kind] || b.fav.at - a.fav.at);
    const out = [];
    for (const r of rows) {
      const like = favSame(r.fav), same = out.find((o) => like(o.fav) || o.target.kind === "movie" && r.target.kind === "movie" && o.target.m === r.target.m);
      if (!same) {
        out.push(r);
        continue;
      }
      same.fav = { ...same.fav, title: rowTitle(same) };
    }
    return out.map((r) => stripEventWords(r.fav.title) !== r.fav.title ? { ...r, fav: { ...r.fav, title: rowTitle(r) } } : r);
  }
  var rowTitle = (r) => r.target.kind === "movie" ? r.target.m.title : r.target.kind === "soon" ? r.target.u.title : r.fav.title;
  function favSnapGet(sig) {
    try {
      const c = JSON.parse(cacheGet("fav-rows.json") || "null");
      return c && c.sig === sig && Array.isArray(c.rows) && Date.now() - c.at < 7 * 864e5 ? c.rows : null;
    } catch (_) {
      return null;
    }
  }
  function favSnapSet(sig, rows) {
    try {
      cacheSet("fav-rows.json", JSON.stringify({ sig, at: Date.now(), rows }));
    } catch (_) {
    }
  }
  var railSpan = (hot) => hot ? todayTPE() : weekStart();
  function railSnapGet(hot) {
    try {
      const c = JSON.parse(cacheGet(hot ? "home-hot-rows.json" : "home-week-rows.json") || "null");
      return c && c.span === railSpan(hot) && Array.isArray(c.rows) && c.rows.length ? c.rows : null;
    } catch (_) {
      return null;
    }
  }
  function railSnapSet(hot, rows) {
    const name = hot ? "home-hot-rows.json" : "home-week-rows.json", now = JSON.stringify({ span: railSpan(hot), rows });
    try {
      if (cacheGet(name) !== now) cacheSet(name, now);
    } catch (_) {
    }
  }
  function railKeep(list, shown) {
    if (!shown || shown.length !== list.length) return list;
    const at = new Map(shown.map((x, i) => [x.title, i]));
    return at.size === list.length && list.every((x) => at.has(x.title)) ? list.slice().sort((a, b) => at.get(a.title) - at.get(b.title)) : list;
  }
  async function favMovieBox(fav) {
    const b = await loadBoxOfficeFull().catch(() => null);
    if (!b || !b.years) return null;
    const ix = !fav.fest && /^tt\d+$/.test(fav.fid || "") ? await loadFilmIndex().then((r) => r.ix).catch(() => null) : null;
    for (const y of Object.keys(b.years).sort().reverse()) {
      const x = b.years[y].find((i) => communityKey(i.name) === fav.key.replace(SLOT, "") && !(ix && favOther(ix, fav, i.name, i.release)));
      if (x) return x;
    }
    return null;
  }
  function soonGroups(list) {
    const out = [];
    for (const m of list) {
      const key = m.release && /^\d{4}-\d{2}/.test(m.release) ? m.release.slice(0, 7) : "";
      const g = out.find((x) => x.key === key);
      if (g) g.items.push(m);
      else out.push({ key, items: [m] });
    }
    out.sort((a, b) => (a.key || "9999").localeCompare(b.key || "9999"));
    const thisYear = todayTPE().slice(0, 4);
    return out.map((g) => ({ title: `${g.key ? `${g.key.slice(0, 4) === thisYear ? "" : g.key.slice(0, 4) + " 年 "}${Number(g.key.slice(5, 7))} 月` : "日期未定"}（${g.items.length}）`, items: g.items }));
  }
  var PRE_LABEL = "搶先場";
  var nowTag = (m) => m.pre ? { text: PRE_LABEL, tone: "soon" } : nextShow(m) ? void 0 : { text: "上映中", tone: "now" };
  var nextShow = (m) => m.noShowToday && m.only && m.next ? `${Number(m.next.slice(5, 7))}/${Number(m.next.slice(8, 10))} 有場次` : "";
  function movieLines(m) {
    const rel = (d) => `${mdY(d)} 上映`;
    const head = [m.pre && m.release ? `${rel(m.release)}｜${PRE_LABEL}` : "", m.noShowToday ? nextShow(m) || "今天無場次" : m.comingSoon ? m.release ? rel(m.release) : "" : ""].filter(Boolean).join("｜");
    const old = m.pre || m.comingSoon ? null : oldFilm(m.title, m.release);
    return [[head, old ? old.tag : "", m.only || "", m.runtime ? `${m.runtime} 分鐘` : "", ratingShort(m.rating), m.cinemaCount && !m.only ? `${m.cinemaCount} 間影城` : ""].filter(Boolean).join("｜"), m.en || ""];
  }
  var movieDayCache = {};
  var mergedDayCache = {};
  var chainDayCache = {};
  var bareSet = /* @__PURE__ */ new WeakSet();
  var bareDays = /* @__PURE__ */ new WeakMap();
  async function movieDay(slug, date) {
    const ck = slug + "|" + (date || "");
    if (chainDayCache[ck]) return chainDayCache[ck];
    const out = await movieDayChain(slug, date);
    if (out.day.release) {
      const e = await metaOf(out.day.title).catch(() => null);
      if (e && e.rd && e.rd0 && e.rd0 === out.day.release.slice(0, 10)) out.day.release = e.rd;
    }
    await Promise.race([loadOverAll().catch(() => null), delay(1200)]);
    const ro = runtimeOver(out.day.title, out.day.release);
    if (ro) out.day.runtime = ro.rt;
    const src = out.day, had = out.chained ? chainDayCache[ck] : bareDays.get(src);
    if (had) return had;
    const day = { ...src, title: plainTitles[slug] || src.title, cinemas: src.cinemas.map((c) => ({ ...c, versions: c.versions.map((v) => ({ ...v, label: zhLabel(v.label) })) })) };
    if (out.chained) chainDayCache[ck] = day;
    else {
      bareDays.set(src, day);
      bareSet.add(day);
    }
    return day;
  }
  async function twFilmOn(names, d) {
    const off = Math.round((Date.parse(d + "T00:00:00Z") - Date.parse(todayTPE() + "T00:00:00Z")) / 864e5);
    if (!metaOn || off < 0 || off > 6) return null;
    const data = await loadTwData(off >= 2), next = off === 1 ? await loadTwData(true).catch(() => null) : null;
    if (!data || Object.keys(data.days).length < 60) return null;
    const mine = (l) => l.filter((m) => names.indexOf(normTitle(m.title)) >= 0), out = { day: false, late: false, early: false };
    let have = 0;
    for (const id of Object.keys(data.days)) {
      const hit = data.days[id][d];
      if (!hit || hit.date !== d) continue;
      have++;
      const ms = mine(twListOf(data, id, d, next));
      if (dayTimes(ms)) out.day = true;
      if (lateTimes(ms).length) out.late = true;
      if (twOwnDay(id) && lateTimes(mine(hit.movies || [])).length) out.early = true;
    }
    return have >= 30 ? out : null;
  }
  async function movieDayChain(slug, date) {
    const today = todayTPE();
    const chainJob = Promise.race([chainAll(), delay(1500).then(() => null)]);
    let base = isChainSlug(slug) ? null : await movieDayTw(slug, date).catch(() => null);
    const chain = await (isChainSlug(slug) ? chainAll() : chainJob);
    if (!chain && isChainSlug(slug)) throw new Error("秀泰的場次暫時讀不到，請稍後再試");
    if (!chain) return { day: base || await movieDayTw(slug, date), chained: false };
    let pure = false;
    if (isChainSlug(slug)) {
      const title = slug.slice(CHAIN_SLUG.length), key = normTitle(title);
      if (!moviesCache) await loadMovies().catch(() => null);
      const also = (chainAlts[slug] || []).map((t) => normTitle(t));
      let info = null;
      const days = {};
      for (const id of Object.keys(chain)) for (const d of Object.keys(chain[id].schedules || {})) {
        const m = chain[id].schedules[d].find((x) => normTitle(x.title) === key) || chain[id].schedules[d].find((x) => also.indexOf(normTitle(x.title)) >= 0);
        if (m && aliveDay(d, [m])) {
          days[d] = true;
          info = info || m;
        }
      }
      const all2 = Object.keys(days).sort();
      if (!all2.length || !info) throw new Error("這部片目前沒有場次");
      base = { title, en: "", rating: info.rating || "", runtime: info.runtime || 0, date: date && days[date] ? date : all2[0], dates: [], cinemas: [] };
      if (isAudio(title)) {
        const o = (moviesCache || []).find((x) => normTitle(x.title) === normTitle(filmTitle(title)) && !isChainSlug(x.slug));
        const h = o ? await movieDayTw(o.slug, void 0).catch(() => null) : null;
        if (h) base = { ...h, title, rating: base.rating || h.rating, runtime: base.runtime || h.runtime, date: base.date, dates: [], cinemas: [] };
      }
      pure = true;
    } else if (date && (!base || base.date !== date)) {
      const head = await movieDayTw(slug, void 0).catch(() => null);
      if (!head) {
        if (base) return { day: base, chained: false };
        throw new Error("讀不到這部片的場次");
      }
      base = { ...head, date, cinemas: [] };
      pure = true;
    }
    if (!base) return { day: await movieDayTw(slug, date), chained: false };
    const names = [base.title, slug, ...altSlugs[slug] || [], ...chainAlts[slug] || []].map((t) => normTitle(t)).filter(Boolean);
    const hitOf = (list) => (list || []).filter((m) => names.indexOf(normTitle(m.title)) >= 0);
    const want = base.date;
    const more = {}, reg = {}, nights = {};
    const yest = lastNight();
    const add = [];
    for (const id of Object.keys(chain)) {
      const sch = chain[id].schedules || {};
      for (const d of Object.keys(sch)) {
        const ms = d >= today || d === yest ? hitOf(sch[d]) : [];
        if (!ms.length || !aliveDay(d, ms)) continue;
        more[d] = true;
        if (d !== yest && dayTimes(ms)) reg[d] = true;
        if (lateTimes(ms).length) nights[d] = true;
      }
      const vs = hitOf(sch[want]).flatMap((m) => normTitle(m.title) === normTitle(base.title) ? m.versions : formatLabels(m.title, eventLabels(m.title, m.versions)));
      if (vs.length) add.push({ id, versions: vs });
    }
    const listed = (base.dates.length ? base.dates : pure ? [] : [base.date]).filter((d) => d >= today || more[d]), gone = {};
    await Promise.all(listed.filter((d) => !reg[d] && d !== yest).map(async (d) => {
      const got = await twFilmOn(names, d).catch(() => null);
      if (!got) return;
      if (got.day) reg[d] = true;
      if (got.late) nights[d] = true;
      if (!got.day && !got.late && !more[d]) {
        gone[d] = true;
        if (got.early && addDays(d, -1) >= today) {
          more[addDays(d, -1)] = true;
          nights[addDays(d, -1)] = true;
        }
      }
    }));
    const dates = Array.from(/* @__PURE__ */ new Set([...listed.filter((d) => !gone[d]), ...Object.keys(more)])).sort();
    const tags = { late: dates.filter((d) => !!nights[d] && !reg[d]), nights: Object.keys(nights).sort() };
    if (!date && dates.length && dates.indexOf(want) < 0) return movieDayChain(slug, dates.find((d) => d >= today) || dates[0]);
    const plains = [base.title, slug, ...altSlugs[slug] || [], ...chainAlts[slug] || []].map((t) => plainTitle(t)).filter(Boolean);
    const offDrop = (id) => {
      const day = (chain[id]?.schedules || {})[want];
      return OFFICIAL_FIRST.test(id) && !!day?.length && !day.some((m) => plains.indexOf(plainTitle(m.title)) >= 0);
    };
    if (!add.length && dates.length === base.dates.length && !base.cinemas.some((c) => offDrop(c.id))) return { day: { ...base, ...tags }, chained: true };
    const all = add.length ? await loadCinemas().catch(() => []) : [];
    const cinemas = base.cinemas.filter((c) => !offDrop(c.id)).map((c) => ({ ...c, versions: c.versions.map((v) => ({ ...v, times: v.times.slice() })) }));
    for (const a of add) {
      let c = cinemas.find((x) => x.id === a.id);
      if (!c) {
        const info = all.find((x) => x.id === a.id);
        if (!info) continue;
        cinemas.push(c = { id: a.id, name: info.name, city: info.city, district: info.district, address: info.address || "", versions: [], full: true });
      }
      c.versions = OFFICIAL_FIRST.test(a.id) ? dropEventDup(a.versions) : mergeOfficial(c.versions, a.versions);
    }
    return { day: { ...base, ...tags, dates, cinemas }, chained: true };
  }
  async function movieDayTw(slug, date) {
    if (!moviesCache) await loadMovies().catch(() => null);
    const alts = altSlugs[slug] || [];
    if (!alts.length) return movieDayOne(slug, date);
    const ck = slug + "|" + (date || "");
    if (mergedDayCache[ck]) return mergedDayCache[ck];
    const firsts = (await Promise.all([slug, ...alts].map((s) => movieDayOne(s, void 0).then((d) => ({ s, d }), () => null)))).filter((x) => !!x);
    if (!firsts.length) return movieDayOne(slug, date);
    const dates = Array.from(new Set(firsts.flatMap((x) => x.d.dates.length ? x.d.dates : [x.d.date]))).sort();
    const want = date || firsts.map((x) => x.d.date).sort()[0];
    const mark = (d, s) => {
      if (!d || s === slug) return d;
      return { ...d, cinemas: d.cinemas.map((c) => ({ ...c, versions: formatLabels(s, eventLabels(s, c.versions)) })) };
    };
    const days = (await Promise.all(firsts.map((x) => x.d.date === want ? Promise.resolve(mark(x.d, x.s)) : x.d.dates.indexOf(want) >= 0 ? movieDayOne(x.s, want).then((d) => mark(d, x.s)).catch(() => null) : Promise.resolve(null)))).filter((d) => !!d);
    const head = firsts[0].s === slug ? firsts[0].d : firsts[0].d;
    const all = firsts.map((x) => x.d);
    const first = (key) => head[key] || (all.find((d) => d[key]) || head)[key];
    const cinemas = [];
    for (const d of days) for (const c of d.cinemas) {
      const old = cinemas.find((x) => x.id === c.id);
      if (!old) {
        cinemas.push({ ...c, versions: c.versions.map((v) => ({ ...v, times: v.times.slice() })) });
        continue;
      }
      for (const v of c.versions) {
        const ov = old.versions.find((x) => x.label === v.label);
        if (ov) ov.times = Array.from(/* @__PURE__ */ new Set([...ov.times, ...v.times])).sort();
        else old.versions.push({ ...v, times: v.times.slice() });
      }
    }
    const out = { ...head, en: first("en"), rating: first("rating"), runtime: first("runtime"), image: first("image"), release: all.map((d) => d.release || "").filter(Boolean).sort()[0] || head.release, intro: first("intro"), director: first("director"), cast: first("cast"), date: want, dates, cinemas };
    return mergedDayCache[ck] = out;
  }
  async function twMoviesRaw() {
    return parse("parseTwMovies", await getText(TW + "/movies/"));
  }
  async function twMovieHeadRaw(slug) {
    const path = encodeURIComponent(slug).replace(/%3A/gi, ":");
    const { cinemas, ...head } = await parse("parseTwMovieDay", await getText(`${TW}/movies/${path}/`));
    return { ...head, cids: cinemas.map((c) => c.id) };
  }
  var loadTwMovies = () => loadServed("tw-movies", TW_MOVIES_URL, 3, (d) => Array.isArray(d.list) && !!d.heads && typeof d.heads === "object");
  async function movieDayServed(slug, date) {
    if (!metaOn) return null;
    const s = await loadTwMovies();
    const head = s && s.heads[slug];
    if (!head || !head.date) return null;
    const day = date || head.date, today = todayTPE();
    const off = Math.round((Date.parse(day + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 864e5);
    if (off < 0) {
      const { cids: _ids2, ...rest2 } = head;
      return { ...rest2, date: day, dates: head.dates.slice(), cinemas: [] };
    }
    if (off > 6) return null;
    if (date && date !== head.date && head.dates.length && head.dates.indexOf(date) < 0) return null;
    const data = await loadTwData(off >= 2);
    if (!data) return null;
    const far = off === 1 ? await loadTwData(true).catch(() => null) : null;
    const tw = (await loadCinemas()).filter((c) => c.source === "tw");
    let have = 0;
    const names = [head.title, slug].map((t) => normTitle(t)).filter(Boolean);
    const cinemas = [];
    for (const c of tw) {
      const hit = data.days[c.id]?.[day];
      if (!hit || hit.date !== day) continue;
      if (!OFFICIAL_FIRST.test(c.id)) have++;
      const ms = twListOf(data, c.id, day, far).filter((m) => names.indexOf(normTitle(m.title)) >= 0);
      const versions = ms.flatMap((m) => m.versions).filter((v) => v.times.length).map((v) => ({ ...v, times: v.times.slice() }));
      if (versions.length) cinemas.push({ id: c.id, name: c.name, city: c.city, district: c.district, address: hit.address || c.address || "", versions });
    }
    const need = tw.filter((c) => !OFFICIAL_FIRST.test(c.id)).length;
    if (!need || have < need * 0.9) return null;
    if (!cinemas.length && head.dates.indexOf(day) >= 0) return null;
    if (day === head.date && head.cids) for (const id of head.cids) {
      if (OFFICIAL_FIRST.test(id) || cinemas.some((c) => c.id === id)) continue;
      const hit = data.days[id]?.[day];
      if (hit && hit.date === day && !(hit.movies || []).some((m) => names.indexOf(normTitle(m.title)) >= 0)) return null;
    }
    const { cids: _ids, ...rest } = head;
    return { ...rest, date: day, dates: head.dates.slice(), cinemas };
  }
  async function twMoviePage(url) {
    const d = await parse("parseTwMovieDay", await getText(url));
    const cinemas = d.cinemas.map((c) => twOwnDay(c.id) ? { ...c, versions: c.versions.map((v) => ({ ...v, times: v.times.filter((t) => !isLate(t)) })).filter((v) => v.times.length) } : c).filter((c) => c.versions.length);
    return { ...d, cinemas };
  }
  async function movieDayOne(slug, date) {
    const path = encodeURIComponent(slug).replace(/%3A/gi, ":");
    const url = `${TW}/movies/${path}/${date ? date + "/" : ""}`;
    if (!movieDayCache[url]) {
      const d = await movieDayServed(slug, date).catch(() => null) || await twMoviePage(url);
      await fillRuntimes([d]);
      if (d.cinemas.some((c) => SK_AT[c.id])) {
        const at = await loadAtData().catch(() => null);
        d.cinemas = d.cinemas.filter((c) => {
          const keys = skFilmsIn(at, c.id, d.date);
          return !keys || skKeeps(keys, d.title);
        });
      }
      movieDayCache[url] = d;
    }
    return movieDayCache[url];
  }
  async function movieCinemaVersions(c, date, title) {
    const r0 = await moviesOfRaw(c, date), r = { movies: zhMovies(r0.movies) };
    const k = normTitle(title), bk = normTitle(baseTitle(title));
    const hit = r.movies.find((m) => normTitle(m.title) === k) || r.movies.find((m) => normTitle(baseTitle(m.title)) === bk);
    return hit && hit.versions.some((v) => v.times.length) ? hit.versions : null;
  }
  async function fillMovieDay(day, ids) {
    const todo = day.cinemas.filter((c) => !c.full && (!ids || ids.indexOf(c.id) >= 0));
    const queue = todo.slice();
    await Promise.all(
      Array.from({ length: Math.min(6, queue.length) }, async () => {
        for (let c = queue.shift(); c; c = queue.shift()) {
          try {
            const cinema = { id: c.id, name: c.name, city: c.city, district: c.district, source: "tw", url: `${TW}/cinemas/${c.id}/`, address: c.address };
            const full = await movieCinemaVersions(cinema, day.date, day.title);
            const count = (vs) => vs.reduce((a, v) => a + v.times.length, 0);
            if (full && count(full) >= count(c.versions)) c.versions = full;
            c.full = true;
            delete c.missAt;
          } catch (_) {
            c.missAt = Date.now();
          }
        }
      })
    );
    return day;
  }
  var chainWait = (day) => bareSet.has(day) ? chainAll() : null;
  var movieDayFilled = (day, ids) => day.cinemas.every((c) => c.full || !!c.missAt && Date.now() - c.missAt < 6e4 || ids.indexOf(c.id) < 0);
  async function cinemaAddress(c) {
    if (c.address) return c.address;
    try {
      return (await datesOf(c)).address || "";
    } catch (_) {
      return "";
    }
  }
  var FORMATS = ["IMAX", "杜比", "4DX", "MX4D", "ScreenX", "巨幕", "LED", "頂級廳", "3D"];
  var FORMAT_RE = {
    IMAX: /IMAX/i,
    杜比: new RegExp("DOLBY|杜比|(?<![A-Z])DVA(?![A-Z])|ATMOS", "i"),
    // Dolby Cinema、秀泰的 DVA（Dolby Vision＋Atmos）、Atmos 廳
    "4DX": /4DX/i,
    MX4D: /MX4D/i,
    ScreenX: /SCREEN\s*X/i,
    巨幕: /巨幕|寬巨|TITAN|LUXE|ULTRA/i,
    // 秀泰 巨幕／寬巨／ULTRA、MUVIE TITAN、新光 LUXE
    LED: new RegExp("(?<![A-Z])LED(?![A-Z])|ONYX", "i"),
    // LG LED Cinema 等 LED 螢幕廳
    頂級廳: /gold\s*class|mucrown|金鑽|貴賓|VIP|皇家|丹普|REMMI/i,
    "3D": new RegExp("(?<![A-Z0-9])3D", "i")
  };
  function formatsOf(label) {
    return FORMATS.filter((f) => FORMAT_RE[f].test(label));
  }
  function filterVersions(versions, format) {
    return format ? versions.filter((v) => formatsOf(v.label).indexOf(format) >= 0) : versions;
  }
  function filterVersionsAny(versions, formats) {
    return formats.length ? versions.filter((v) => formatsOf(v.label).some((f) => formats.indexOf(f) >= 0)) : versions;
  }
  function movieRows(days, opt) {
    const rows = [];
    const order = [];
    for (const day of days.slice().sort((a, b) => a.date.localeCompare(b.date)))
      for (const c of day.cinemas) {
        if (opt.cities.length && opt.cities.indexOf(c.city) < 0) continue;
        if (opt.favIds && opt.favIds.indexOf(c.id) < 0) continue;
        const versions = filterVersionsAny(showMark(c.id, day.date, day.title, c.versions, !!c.full), opt.formats).filter((v) => !opt.event || labelEvent(v.label)[0]);
        if (!versions.length) continue;
        if (order.indexOf(c.id) < 0) order.push(c.id);
        rows.push({ day, date: day.date, cinema: { ...c, versions } });
      }
    const cityRank = (x) => CITY_ORDER.indexOf(x) + 1 || 99;
    return rows.sort((a, b) => cityRank(a.cinema.city) - cityRank(b.cinema.city) || order.indexOf(a.cinema.id) - order.indexOf(b.cinema.id) || a.date.localeCompare(b.date));
  }
  async function movieDays(slug, dates) {
    const got = await Promise.all(dates.map((d) => movieDay(slug, d).catch(() => null)));
    return got.filter((d) => !!d);
  }
  var FESTIVAL_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/festival.json";
  function twMovieUrl(slug) {
    return slug && !isChainSlug(slug) ? `${TW}/movies/${encodeURIComponent(slug).replace(/%3A/gi, ":")}/` : "";
  }
  async function tmdbMovieUrl(title, release, id) {
    let tm = Number(id) || 0;
    if (!tm) {
      const me = await metaOf(title, release).catch(() => null);
      tm = me && me.pe && Number(me.pe.tm) || 0;
    }
    if (!tm && release && /\d{4}/.test(release)) {
      const yr = yearRatingsLatest || await Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]);
      const rec = yr ? yr.ratings[yearRatingKey(title, release)] : null;
      tm = rec && Number(rec.tm) || 0;
    }
    if (!tm) {
      const oi = officialIdents[communityKey(title)];
      tm = oi && Number(oi.tm) || 0;
    }
    return tm ? `https://www.themoviedb.org/movie/${tm}?language=zh-TW` : "";
  }
  function officialAbout(title) {
    const oi = officialIdents[communityKey(title)];
    return oi && (oi.o || oi.dr || oi.ca) ? { intro: oi.o || "", director: oi.dr || "", cast: oi.ca || "" } : null;
  }
  async function officialAboutFor(title, release) {
    const oi = officialIdents[communityKey(title)];
    if (!oi) return null;
    const adm = await identOver(title, release).catch(() => null);
    return adm && adm.id && oi.id !== adm.id ? null : officialAbout(title);
  }
  async function castOf(me) {
    if (me.pe && me.pe.i || me.ab && me.ab.i) return { pe: me.pe, ab: me.ab };
    const id = me.im && me.im.id;
    if (!id || !(me.pe || me.ab)) return {};
    const d = await Promise.race([loadServed("cast-now", CAST_URL, 72, (x) => !!x.f && typeof x.f === "object").catch(() => null), delay(1e3).then(() => null)]);
    if (!d) lateAsked = true;
    return d ? d.f[id] || {} : { wait: true };
  }
  async function movieAboutOver(title, release) {
    const me = await metaOf(title, release);
    if (!me || !me.imo || !me.ab || !overKeyOf(title, release)) return null;
    const c = await castOf(me), ab = { ...c.ab, t: me.ab.t };
    return { ...c.wait ? { wait: true } : {}, intro: String(ab.t || ""), director: String(ab.d || ""), cast: String(ab.c || ""), producer: String(ab.pr || ""), writer: String(ab.w || ""), ...Array.isArray(ab.i) ? { ids: ab.i } : {} };
  }
  async function moviePeople(title, release) {
    const me = await metaOf(title, release).catch(() => null);
    const p = me && me.pe ? (await castOf(me)).pe : null, pe = p && Array.isArray(p.i) && (p.d || p.c) ? p : null;
    return pe ? { director: String(pe.d || ""), cast: String(pe.c || ""), producer: String(pe.pr || ""), writer: String(pe.w || ""), ids: pe.i } : null;
  }
  var INTRO_NOW_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/intro-now.json";
  async function introNow(title, release) {
    title = filmTitle(title);
    const me = await metaOf(title, release).catch(() => null);
    const id = me && me.im && me.im.id;
    if (!id) return null;
    const d = await loadServed("intro-now", INTRO_NOW_URL, 24 * 7, (x) => !!x.f && typeof x.f === "object").catch(() => null);
    const v = d && (d.f[normTitle(title)] || d.f[normTitle(baseTitle(title))]);
    return v && v.id === id && v.t ? { intro: v.t, ...v.l ? { lang: v.l } : {} } : null;
  }
  function introLangName(l) {
    if (!l || /^zh-(TW|HK)$|^zh$/.test(l)) return "";
    const N = { en: "英文", ja: "日文", ko: "韓文", fr: "法文", de: "德文", es: "西班牙文", it: "義大利文", th: "泰文", "zh-CN": "簡體中文" };
    return N[l] || "原文";
  }
  var aboutWith = (base, pe) => pe ? { intro: base && base.intro || "", ...base && base.lang ? { lang: base.lang } : {}, ...pe } : base || {};
  function movieAbout(d) {
    const lines = creditLines(d ? { d: d.director || "", c: d.cast || "", pr: d.producer || "", w: d.writer || "", i: d.ids } : null);
    return { text: d && d.intro || "", ...d && d.intro && d.lang ? { lang: d.lang } : {}, credits: lines.map((l) => `${l.label}：${l.people.map((p) => p.name).join("、")}`).join("\n"), lines };
  }
  function festivalTrailer(film) {
    return /^https:\/\//.test(film.trailer || "") ? { url: film.trailer, label: "觀看預告" } : { url: `https://www.youtube.com/results?search_query=${encodeURIComponent(film.title + " 預告")}`, label: "搜尋預告" };
  }
  var festivalsNow = [];
  function festivalState(f) {
    const today = todayTPE();
    return f.end < today ? "past" : f.start > today ? "soon" : "now";
  }
  var festivalYearsNow = [];
  var festivalSort = (list) => {
    const rank = { now: 0, soon: 1, past: 2 };
    return list.filter((f) => f && Array.isArray(f.sessions) && f.sessions.length > 0).sort((a, b) => rank[festivalState(a)] - rank[festivalState(b)] || (festivalState(a) === "soon" ? a.start.localeCompare(b.start) : b.start.localeCompare(a.start)));
  };
  async function loadFestivals(year) {
    const thisYear = Number(todayTPE().slice(0, 4));
    const data = await loadServed("festival", FESTIVAL_URL, 24 * 14, (d) => Array.isArray(d.festivals)).catch(() => null);
    festivalsNow = festivalSort(data ? data.festivals : []);
    const years = new Set((data && Array.isArray(data.years) ? data.years : []).filter((y) => y >= 2e3 && y <= thisYear && (y !== thisYear || festivalsNow.length > 0)));
    if (festivalsNow.length) years.add(thisYear);
    festivalYearsNow = Array.from(years).sort((a, b) => b - a);
    const want = year && festivalYearsNow.indexOf(year) >= 0 ? year : festivalsNow.length ? thisYear : festivalYearsNow[0] || thisYear;
    if (want === thisYear) return festivalsNow;
    const old = await loadServed(`festival-${want}`, FESTIVAL_URL.replace(/\.json$/, `-${want}.json`), 24 * 30, (d) => Array.isArray(d.festivals)).catch(() => null);
    return festivalSort(old ? old.festivals : []);
  }
  var FESTIVAL_INDEX_URL = FESTIVAL_URL.replace(/festival\.json$/, "festival-index.json");
  var festivalKeys = null;
  var festivalPeekJob = null;
  var festivalPeekAt = 0;
  function festivalsPeek() {
    if (festivalsNow.length) return Promise.resolve();
    if (festivalPeekJob && Date.now() - festivalPeekAt < 20 * 6e4) return festivalPeekJob;
    festivalPeekAt = Date.now();
    const job = (async () => {
      const d = await loadServed("festival-index", FESTIVAL_INDEX_URL, 24 * 14, (x) => Array.isArray(x.titles) && Array.isArray(x.years)).catch(() => null);
      if (!d) {
        await loadFestivals().catch(() => []);
        return;
      }
      if (festivalsNow.length) return;
      const thisYear = Number(todayTPE().slice(0, 4));
      const years = new Set(d.years.filter((y) => y >= 2e3 && y <= thisYear && (y !== thisYear || d.n > 0)));
      if (d.n > 0) years.add(thisYear);
      festivalYearsNow = Array.from(years).sort((a, b) => b - a);
      festivalKeys = new Set(d.titles.map((t) => communityKey(t)));
    })();
    festivalPeekJob = job;
    return job;
  }
  var festLogNow = null;
  var festLogAt = 0;
  async function loadFestLog() {
    const d = await loadServed("fest-log", FESTIVAL_URL.replace(/festival\.json$/, "fest-log.json"), 24 * 400, (x) => Array.isArray(x.fests) && !!x.films).catch(() => null);
    festLogAt = Date.now();
    if (d) festLogNow = d;
  }
  var festLogReady = () => !!festLogNow || Date.now() - festLogAt < 3e5;
  function festHits(title, release, mins = 0) {
    title = filmTitle(title);
    const d = festLogNow, k = communityKey(title), y = Number(String(release || "").slice(0, 4)) || 0;
    const list = d && Object.prototype.hasOwnProperty.call(d.films, k) ? d.films[k] : null;
    if (!d || !list) return [];
    const only = (d.yr || {})[k];
    if (only && !(y && Math.abs(y - only) <= 1)) return [];
    return list.filter(([i, m]) => d.fests[i] && (m && mins ? Math.abs(m - mins) <= 10 : !!y && Math.abs(y - Number(d.fests[i][2].slice(0, 4))) <= 2)).map(([i]) => ({ id: d.fests[i][0], name: d.fests[i][1], start: d.fests[i][2], end: d.fests[i][3] }));
  }
  var abroadNow = null;
  var abroadAt = 0;
  async function loadAbroad() {
    const [d] = await Promise.all([
      loadServed("fest-abroad", FESTIVAL_URL.replace(/festival\.json$/, "fest-abroad.json"), 24 * 400, (x) => Array.isArray(x.fests) && !!x.films).catch(() => null),
      loadFilmIndex().catch(() => null)
    ]);
    abroadAt = Date.now();
    if (d) abroadNow = d;
  }
  var abroadReady = () => !!abroadNow && !!filmIxNow || Date.now() - abroadAt < 3e5;
  function abroadHits(title, release) {
    title = filmTitle(title);
    if (!abroadNow || !filmIxNow || isMono(title) || comboIs(title)) return [];
    const k = communityKey(title), id = fidPick(filmIxNow, k, Number(String(release || "").slice(0, 4)) || filmHints[k] || 0);
    const list = /^tt\d+$/.test(id) && Object.prototype.hasOwnProperty.call(abroadNow.films, id) ? abroadNow.films[id] : [];
    const today = new Date(Date.now() + 8 * 36e5).toISOString().slice(0, 10);
    return list.filter(([i, d]) => abroadNow.fests[i] && d <= today).map(([i, d]) => ({ name: abroadNow.fests[i], day: d }));
  }
  function abroadLine(list) {
    const at = (n) => abroadNow ? abroadNow.fests.indexOf(n) : 0;
    const names = Array.from(new Set(list.map((x) => x.name))).sort((a, b) => at(a) - at(b));
    return names.slice(0, 2).map((n) => n.replace(/(國際電影節|影展)$/, "")).join("、") + (names.length > 2 ? `等 ${names.length} 個` : "");
  }
  async function festYearFilm(film, f) {
    const [b] = await Promise.all([loadBoxOfficeFull().catch(() => null), loadFestLog()]);
    const k = communityKey(film.title);
    for (const y of Object.keys(b && b.years || {}).sort().reverse()) for (const x of b.years[y]) {
      if (communityKey(x.name) !== k) continue;
      const rt = await filmRuntime(x.name, x.release).catch(() => 0);
      if (festHits(x.name, x.release, rt).some((h) => h.id === f.id)) return x;
    }
    return null;
  }
  async function festivalMaybe(key) {
    if (festivalsNow.length) return true;
    await Promise.race([festivalsPeek(), delay(1500)]);
    return festivalsNow.length > 0 || !festivalKeys || festivalKeys.has(key);
  }
  var festivalYears = () => festivalYearsNow;
  var festivalsAny = () => festivalsNow.length > 0 || festivalYearsNow.length > 0;
  async function festivalFind(id) {
    const y = Number((id.match(/-(\d{4})$/) || [])[1]) || 0;
    return (await loadFestivals(y || void 0)).find((f) => f.id === id) || null;
  }
  async function festivalFilmOf(key, old = false) {
    if (!key) return null;
    const pick = (list) => {
      let best = null;
      for (const f of list) {
        const film = f.films.find((x) => communityKey(x.title) === key);
        if (film && (!best || f.start > best.f.start)) best = { f, film };
      }
      return best;
    };
    const now = pick(await loadFestivals().catch(() => []));
    if (now || !old) return now;
    const thisYear = Number(todayTPE().slice(0, 4));
    for (const y of festivalYearsNow.filter((x) => x !== thisYear).slice(0, 3)) {
      const hit = pick(await loadFestivals(y).catch(() => []));
      if (hit) return hit;
    }
    return null;
  }
  function festivalPeriod(f) {
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    return `${md(f.start)}–${md(f.end)}`;
  }
  function festivalGroups(list) {
    const live = list.filter((f) => festivalState(f) !== "past");
    const past = list.filter((f) => festivalState(f) === "past");
    return [
      { title: "進行中・即將開始", past: false, items: live },
      { title: "已結束（回顧）", past: true, items: past }
    ].filter((g) => g.items.length > 0);
  }
  function festivalPick(list, tab, festId) {
    const live = list.filter((f) => festivalState(f) !== "past");
    const past = list.filter((f) => festivalState(f) === "past");
    const tabs = [
      { id: "live", label: "進行中・即將開始", count: live.length },
      { id: "past", label: "已結束", count: past.length }
    ].filter((t) => t.count > 0);
    const picked = list.find((f) => f.id === festId) || null;
    const where = (f) => festivalState(f) === "past" ? "past" : "live";
    const at = tabs.some((t) => t.id === tab) ? tab : picked ? where(picked) : live.length ? "live" : "past";
    const items = at === "past" ? past : live;
    return { tabs, tab: at, items, f: (picked && items.indexOf(picked) >= 0 ? picked : items[0]) || null };
  }
  var festivalChipNote = (f) => festivalState(f) === "past" ? festivalPeriod(f) : festivalStateLabel(f);
  var festivalStatusLine = (f) => `${festivalStateLabel(f)}｜${festivalPeriod(f)}`;
  var festivalsReady = () => festivalsNow;
  function festivalDates(f) {
    return Array.from(new Set(f.sessions.map((x) => x.date))).sort();
  }
  function festivalDefaultDate(f) {
    const dates = festivalDates(f);
    const today = todayTPE();
    return dates.indexOf(today) >= 0 ? today : dates.find((d) => d > today) || dates[0] || "";
  }
  function festivalStateLabel(f) {
    const st = festivalState(f);
    return st === "now" ? "進行中" : st === "past" ? "已結束" : `${Number(f.start.slice(5, 7))}/${Number(f.start.slice(8, 10))} 開始`;
  }
  function festivalPlace(x) {
    const v = /^MUVIE$/i.test(x.venue) ? "MUVIE CINEMAS" : x.venue;
    const room = /^[A-Za-z0-9 ]+$/.test(x.room) ? `${x.room} 廳` : x.room;
    return [v, room].filter(Boolean).join(" ");
  }
  function festivalDay(f, date) {
    const by = {}, at = (x) => x.date + x.time;
    for (const x of f.sessions) if (!date || x.date === date) (by[x.film] ||= []).push(x);
    const film = (id) => f.films.find((m) => m.id === id) || { id, title: "（片名未提供）", mins: 0, rating: "", url: f.site };
    return Object.keys(by).map((id) => ({ film: film(id), sessions: by[id].sort((a, b) => at(a).localeCompare(at(b))) })).sort((a, b) => at(a.sessions[0]).localeCompare(at(b.sessions[0])) || a.film.title.localeCompare(b.film.title));
  }
  function festivalFilmSessions(f, filmId) {
    return f.sessions.filter((x) => x.film === filmId).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }
  function festivalLines(film, sessions) {
    return [
      [film.mins ? `${film.mins} 分鐘` : "", ratingShort(film.rating), `這天 ${sessions.length} 場`].filter(Boolean).join("｜"),
      sessions.map((x) => `${x.time} ${festivalPlace(x)}`).join("、")
    ];
  }
  function festivalAllLine(film, sessions) {
    const days = festivalDayList(sessions), n = sessions.length;
    return [film.mins ? `${film.mins} 分鐘` : "", ratingShort(film.rating), ...n === 1 ? [`${days} ${festivalPlace(sessions[0])}`] : sessions.every((x) => x.date === sessions[0].date) ? [`${days} 共 ${n} 場`] : [`共 ${n} 場`, days]].filter(Boolean).join("｜");
  }
  function festivalDayList(sessions) {
    const days = Array.from(new Set(sessions.map((x) => mdOf(x.date))));
    return days.slice(0, 4).join("、") + (days.length > 4 ? " 等" : "");
  }
  function festivalSearch(list, query) {
    const k = query.trim().toLowerCase().replace(/臺/g, "台");
    if (!k) return [];
    const out = [];
    for (const f of list) for (const film of f.films) if (film.title.toLowerCase().replace(/臺/g, "台").indexOf(k) >= 0) out.push({ f, film, sessions: festivalFilmSessions(f, film.id) });
    return out;
  }
  function festivalSearchLines(f, film, sessions) {
    return [
      [film.mins ? `${film.mins} 分鐘` : "", ratingShort(film.rating), `共 ${sessions.length} 場`].filter(Boolean).join("｜"),
      [f.name, festivalDayList(sessions)].filter(Boolean).join("｜")
    ];
  }
  function festivalCinema(x, cinemas, f) {
    const v = x.venue.replace(/影城$/, "");
    const hit = /^MUVIE$/i.test(v) ? cinemas.find((c) => /MUVIE/i.test(c.name) && /台北|松仁/.test(c.name + c.district)) || cinemas.find((c) => /MUVIE/i.test(c.name)) : cinemas.find((c) => c.name.replace(/影城$/, "") === v) || cinemas.find((c) => v.length >= 4 && c.name.indexOf(v) >= 0);
    return hit || { id: "fest-" + x.venue, name: festivalPlace({ venue: x.venue, room: "" }) || f.name, city: "", district: "", source: "tw", url: f.site };
  }
  function festivalNote(list) {
    if (list.some((f) => festivalState(f) === "now")) return "進行中";
    const next = list.filter((f) => festivalState(f) === "soon").map((f) => f.start).sort()[0] || "";
    return next ? `${Number(next.slice(5, 7))}/${Number(next.slice(8, 10))} 開始` : list.length || festivalYearsNow.length ? "回顧" : "";
  }
  function festivalFooter(f) {
    const past = festivalState(f) === "past" ? "這個影展已經結束，場次留著給你回頭看。" : "";
    return `${past}場次來自${f.source}${festivalState(f) === "past" ? "" : `，${f.ticketing ? `購票會開啟${f.ticketing}` : "購票請到官網"}，是否售完請以售票頁為準`}。影展的片名在院線上映時可能不同。`;
  }
  function distanceKm(a, b) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s));
  }
  function cinemaPos(c) {
    const g = GEO[c.id];
    return g ? { lat: g[0], lng: g[1] } : null;
  }
  function nearest(cinemas, me, limit = 20) {
    return cinemas.map((c) => {
      const p = cinemaPos(c);
      return { cinema: c, km: p ? distanceKm(me, p) : null };
    }).sort((a, b) => (a.km ?? 1e9) - (b.km ?? 1e9)).slice(0, limit);
  }
  function kmLabel(km) {
    if (km === null || km === void 0) return "";
    return km < 1 ? `${Math.round(km * 1e3)} 公尺` : `${km < 10 ? km.toFixed(1) : Math.round(km)} 公里`;
  }
  var WINDOWS = [
    { id: "soon", label: "接下來 3 小時", from: -1, to: -1, todayOnly: true },
    { id: "morning", label: "中午前", from: 0, to: 12 * 60 },
    { id: "afternoon", label: "下午 12–17 點", from: 12 * 60, to: 17 * 60 },
    { id: "evening", label: "晚上 17–21 點", from: 17 * 60, to: 21 * 60 },
    { id: "night", label: "深夜 21 點後", from: 21 * 60, to: 29 * 60 },
    { id: "all", label: "整天", from: 0, to: 29 * 60 }
  ];
  function showMinute(t) {
    const [h, m] = t.split(":").map(Number);
    return (isLate(t) ? h + 24 : h) * 60 + m;
  }
  async function findShowtimes(scope, date, win, format = "", onProgress) {
    let plans = [{ date, from: win.from, to: win.to }];
    if (win.id === "soon") {
      const hm = nowHM();
      const now = showMinute(hm);
      if (isLate(hm) && date === todayTPE()) {
        const dayEnd = 29 * 60;
        plans = [{ date: addDays(date, -1), from: now, to: Math.min(now + 180, dayEnd) }];
        if (now + 180 > dayEnd) plans.push({ date, from: 5 * 60, to: now + 180 - 24 * 60 });
      } else {
        plans = [{ date, from: now, to: now + 180 }];
      }
    }
    const hits = [];
    const failed = /* @__PURE__ */ new Set();
    const noData = /* @__PURE__ */ new Set();
    let done = 0;
    const queue = scope.slice();
    async function worker() {
      for (let item = queue.shift(); item; item = queue.shift()) {
        for (const plan of plans) {
          for (const pg of [{ page: plan.date }]) {
            try {
              const r = await moviesOf(item.cinema, pg.page);
              for (const m of r.movies)
                for (const v of filterVersions(m.versions, format))
                  for (const t of v.times) {
                    const min = showMinute(t);
                    if (min >= plan.from && min < plan.to)
                      hits.push({ cinema: item.cinema, movie: m, version: v, time: t, date: pg.page, km: item.km, ctx: { booking: r.booking, sourceUrl: r.sourceUrl, address: r.address } });
                  }
            } catch (_) {
              let known = null;
              try {
                known = (await datesOf(item.cinema)).dates;
              } catch (_2) {
              }
              if (known && known.indexOf(pg.page) < 0) {
                if (pg.page === date) noData.add(item.cinema.name);
              } else failed.add(item.cinema.name);
            }
          }
        }
        onProgress && onProgress(++done, scope.length);
      }
    }
    await Promise.all([0, 1, 2, 3, 4, 5].map(worker));
    hits.sort((a, b) => showMinute(a.time) - showMinute(b.time) || (a.km ?? 1e9) - (b.km ?? 1e9));
    return { hits, failed: Array.from(failed), noData: Array.from(noData).filter((n) => !failed.has(n)) };
  }
  async function findShowtimesMulti(scope, dates, winIds, formats = []) {
    const today = todayTPE();
    const days = Array.from(new Set(dates.length ? dates : [today])).sort();
    let wins = WINDOWS.filter((w) => winIds.indexOf(w.id) >= 0);
    if (!wins.length || wins.some((w) => w.id === "all")) wins = WINDOWS.filter((w) => w.id === "all");
    const seen = /* @__PURE__ */ new Set();
    const hits = [];
    const failed = /* @__PURE__ */ new Set();
    const noData = /* @__PURE__ */ new Set();
    for (const day of days) {
      const use = wins.filter((w) => !w.todayOnly || day === today);
      for (const w of use) {
        const r = await findShowtimes(scope, day, w, "");
        for (const h of r.hits) {
          if (formats.length && !formatsOf(h.version.label).some((f) => formats.indexOf(f) >= 0)) continue;
          const k = [h.cinema.id, h.date, h.movie.title, h.version.label, h.time].join("|");
          if (seen.has(k)) continue;
          seen.add(k);
          hits.push({ ...h, day });
        }
        r.failed.forEach((n) => failed.add(n));
        r.noData.forEach((n) => noData.add(n));
      }
    }
    hits.sort((a, b) => (a.day || "").localeCompare(b.day || "") || showMinute(a.time) - showMinute(b.time) || (a.km ?? 1e9) - (b.km ?? 1e9));
    return { hits, failed: Array.from(failed), noData: Array.from(noData).filter((n) => !failed.has(n)) };
  }
  function multiLabel(dates, winIds) {
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const ds = dates.slice().sort();
    const run = ds.every((d, i) => !i || d === addDays(ds[i - 1], 1));
    const day = ds.length === 1 ? md(ds[0]) : run ? `${md(ds[0])}–${md(ds[ds.length - 1])}` : `${ds.length} 天`;
    const wins = WINDOWS.filter((w2) => winIds.indexOf(w2.id) >= 0);
    const w = !wins.length || wins.some((x) => x.id === "all") ? "整天" : wins.length === 1 ? wins[0].label : `${wins.length} 個時段`;
    return `${day}｜${w}`;
  }
  function multiDetail(dates, winIds) {
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const wins = WINDOWS.filter((w2) => winIds.indexOf(w2.id) >= 0);
    const w = !wins.length || wins.some((x) => x.id === "all") ? "整天" : wins.map((x) => x.label).join("、");
    return `日期：${dates.slice().sort().map(md).join("、")}
時段：${w}`;
  }
  function groupByMovie(hits) {
    const map = {};
    for (const h of hits) {
      const key = normTitle(h.movie.title) || h.movie.title;
      const g = map[key] || (map[key] = { title: h.movie.title, runtime: h.movie.runtime, rating: h.movie.rating, hits: [] });
      if (!g.runtime && h.movie.runtime) g.runtime = h.movie.runtime;
      if (!g.rating && h.movie.rating) g.rating = h.movie.rating;
      g.hits.push(h);
    }
    return Object.values(map).sort((a, b) => b.hits.length - a.hits.length || showMinute(a.hits[0].time) - showMinute(b.hits[0].time));
  }
  function sameListed(list, title, runtime) {
    if (comboLike(title)) return void 0;
    const k = sameMovieKey(title);
    return list.find((m) => sameMovieKey(m.title) === k && !comboLike(m.title) && dayNo(m.title) === dayNo(title) && !(runtime && m.runtime && Math.abs(m.runtime - runtime) > 5));
  }
  function findListedMovie(list, title, runtime = 0) {
    const k = normTitle(title), b = normTitle(baseTitle(title));
    const hit = list.find((m) => normTitle(m.title) === k) || list.find((m) => normTitle(baseTitle(m.title)) === b) || list.find((m) => (chainAlts[m.slug] || []).some((x) => normTitle(x) === k)) || sameListed(list, title, runtime);
    if (hit) return hit;
    const t = String(title || "").trim();
    for (let i = t.indexOf(" "); i > 0; i = t.indexOf(" ", i + 1)) {
      const left = t.slice(0, i).trim(), right = t.slice(i + 1).trim();
      if (!/[\u4e00-\u9fff]/.test(left) || !/[A-Za-z]/.test(right) || /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(right)) continue;
      const zh = normTitle(baseTitle(left)), en = normTitle(right);
      if (!zh) continue;
      const m = list.find((x) => {
        if (normTitle(x.title) !== zh && normTitle(baseTitle(x.title)) !== zh) return false;
        const men = normTitle(x.en || "");
        return !!men && !!en && (men === en || men.indexOf(en) >= 0 || en.indexOf(men) >= 0) || runtime > 0 && x.runtime > 0 && Math.abs(runtime - x.runtime) <= 3;
      });
      if (m) return m;
    }
    return void 0;
  }
  async function officialTitles(r, ident) {
    const list = await loadMovies().catch(() => []);
    const schedules = {};
    for (const day of Object.keys(r.schedules)) {
      const out = [];
      for (const m of r.schedules[day]) {
        const tw = list.length ? findListedMovie(list, m.title, m.runtime) : void 0;
        const rec = tw ? void 0 : ident && ident[`${m.title}|${m.runtime || 0}`];
        const title = tw ? tw.title : rec && rec.t ? rec.t : m.title;
        if (rec && rec.t && (rec.id || rec.p || rec.g || rec.o)) officialIdents[communityKey(rec.t)] = rec;
        const deco = ident && ident[`${m.title}|${m.runtime || 0}`] ? ident[`${m.title}|${m.runtime || 0}`].d || "" : "";
        const fixed = { ...m, title, ...rec && rec.rel ? { release: rec.rel } : {}, ...tw ? { runtime: tw.runtime || m.runtime, rating: tw.rating || m.rating } : {}, versions: m.versions.map((v) => ({ ...v, label: deco ? `${deco}・${v.label}` : v.label, times: v.times.slice() })) };
        if (tw && !deco && normTitle(tw.title) !== normTitle(m.title)) fixed.versions = formatLabels(m.title, eventLabels(m.title, fixed.versions));
        const same = out.find((x) => normTitle(x.title) === normTitle(title));
        if (!same) {
          out.push(fixed);
          continue;
        }
        for (const v of fixed.versions) {
          const sv = same.versions.find((x) => x.label === v.label);
          if (!sv) same.versions.push(v);
          else for (const t of v.times) if (sv.times.indexOf(t) < 0) sv.times.push(t);
        }
        for (const v of same.versions) v.times.sort();
      }
      schedules[day] = splitMono(out);
    }
    return { ...r, schedules };
  }
  var offForMem = {};
  function officialCinemasFor(title, dates) {
    const key = communityKey(title) + "|" + dates.join(",");
    const hit = offForMem[key];
    if (hit && Date.now() - hit.at < 12e4) return hit.job;
    const job = officialCinemasRead(title, dates);
    offForMem[key] = { at: Date.now(), job };
    job.catch(() => {
      if (offForMem[key] && offForMem[key].job === job) delete offForMem[key];
    });
    return job;
  }
  async function officialCinemasRead(title, dates) {
    const ck = communityKey(title), nk = normTitle(title);
    const out = {};
    await Promise.all(EXTRA.map(async (c) => {
      const md = await Promise.race([multiDay(c).catch(() => null), delay(4e3).then(() => null)]);
      if (!md) return;
      for (const date of dates) {
        const mv = (md.schedules[date] || []).find((x) => normTitle(x.title) === nk || communityKey(x.title) === ck);
        if (!mv || !mv.versions.length) continue;
        (out[date] ||= []).push({ id: c.id, name: c.name, city: c.city, district: c.district || "", address: c.address || "", versions: mv.versions.map((v) => ({ ...v, times: v.times.slice() })), full: true });
      }
    }));
    try {
      const at = await Promise.race([loadAtData().catch(() => null), delay(3e3).then(() => null)]) || servedStale("at-data");
      splitDays(at);
      if (at && at.days) {
        const cs = (await loadCinemas().catch(() => [])).filter((c) => c.source === "at");
        const same = (t) => normTitle(t) === nk || communityKey(t) === ck || looseSameFilm(title, t) >= 1;
        for (const c of cs) {
          const days = at.days[c.id.replace(/^at-/, "")] || {};
          for (const date of dates) {
            const day = days[date];
            const mv = day && day.movies ? day.movies.find((x) => same(x.title)) : void 0;
            if (!mv || !mv.versions.length) continue;
            (out[date] ||= []).push({ id: c.id, name: c.name, city: c.city, district: c.district || "", address: day.address || c.address || "", versions: mv.versions.map((v) => ({ ...v, times: v.times.slice() })), full: true });
          }
        }
      }
    } catch (_) {
    }
    return out;
  }
  async function linkMovies(groups) {
    const list = await loadMovies().catch(() => []);
    const linked = groups.map((g) => {
      const movie = findListedMovie(list, g.title, Number(g.runtime) || 0);
      if (!movie) return g;
      const hits = g.hits;
      return { ...g, movie, ...hits ? { hits: hits.map((h) => {
        const t = h.movie.title, v = normTitle(t) === normTitle(movie.title) ? h.version : formatLabels(t, [h.version])[0];
        return v === h.version ? h : { ...h, version: v };
      }) } : {} };
    });
    const out = [];
    const bySlug = {};
    for (const g of linked) {
      const m = g.movie;
      if (!m) {
        out.push(g);
        continue;
      }
      const first = bySlug[m.slug];
      if (first) {
        if (first.hits && g.hits) first.hits = first.hits.concat(g.hits).sort((a, b) => (a.day || a.date).localeCompare(b.day || b.date) || showMinute(a.time) - showMinute(b.time));
        if (!first.runtime && g.runtime) first.runtime = g.runtime;
        if (!first.rating && g.rating) first.rating = g.rating;
        continue;
      }
      const one = { ...g, title: m.title, ...m.runtime ? { runtime: m.runtime } : {}, ...m.rating ? { rating: m.rating } : {} };
      bySlug[m.slug] = one;
      out.push(one);
    }
    if (out.every((g) => g.hits)) out.sort((a, b) => b.hits.length - a.hits.length || showMinute(a.hits[0].time) - showMinute(b.hits[0].time));
    return out;
  }
  function nowFilter(groups, query) {
    const k = query.trim().toLowerCase().replace(/臺/g, "台");
    if (!k) return groups;
    const has = (s) => String(s || "").toLowerCase().replace(/臺/g, "台").indexOf(k) >= 0;
    const out = [];
    for (const g of groups) {
      if (has(g.title) || has(g.movie?.en || "")) {
        out.push(g);
        continue;
      }
      const hits = g.hits.filter((h) => has(h.cinema.name) || has(h.version.label) || has(h.cinema.city || ""));
      if (hits.length) out.push({ ...g, hits });
    }
    return out;
  }
  var nowGroupLine = (g) => [`${g.hits.length} 場`, g.runtime ? `${g.runtime} 分鐘` : "", ratingShort(g.rating)].filter(Boolean).join("｜");
  var errText = (e) => {
    const m = String(e?.message || e || "");
    if (/JSON|Unexpected|Unrecognized|token|SyntaxError|<|\{/i.test(m)) return "回傳的內容不是預期格式";
    if (/time|network|offline|connect|cancel|host|SSL|TLS|socket/i.test(m)) return "連線失敗";
    return m.replace(/[{}"\[\]]/g, "").trim().slice(0, 40) || "讀取失敗";
  };
  var IMDB_GQL = "https://api.graphql.imdb.com/";
  async function identify(title, en, errs, yearHint = 0) {
    const token = ((await loadSettings()).tmdbToken || "").trim();
    const okYear = (y) => !yearHint || !y || Math.abs(y - yearHint) <= 1;
    const blind = !yearHint;
    const viaImdb = (async () => {
      for (const q of [en, ...searchTitles(title)].filter(Boolean)) {
        const key = q.toLowerCase().replace(/[\\/?#%]/g, " ").trim();
        try {
          const r = await platform().fetchText(`https://v3.sg.media-imdb.com/suggestion/x/${encodeURIComponent(key)}.json`, { "User-Agent": UA });
          const d = JSON.parse(r.body).d || [];
          const sameName = (x) => !!en && q === en && normEn(String(x.l || "")) === normEn(en);
          const pool = d.filter((x) => /^tt/.test(x.id) && (x.qid === "movie" || x.qid === "tvMovie" || x.qid === "video"));
          const exact = pool.filter((x) => sameName(x) || normEn(q).length >= 6 && normEn(String(x.l || "")) === normEn(q));
          const hit = blind ? exact.length === 1 ? exact[0] : void 0 : pool.find((x) => okYear(Number(x.y) || 0) || sameName(x));
          if (hit) return { id: hit.id, name: String(hit.l || en || ""), year: Number(hit.y) || 0 };
        } catch (e) {
          errs.push("IMDb 搜尋暫時讀不到");
        }
      }
      return null;
    })();
    if (!token) return viaImdb;
    const viaTmdb = (async () => {
      try {
        const hit = await tmdbFind(title, token);
        if (hit) {
          const [ids, d] = await Promise.all([tmdb(`/movie/${hit.id}/external_ids`, token), tmdb(`/movie/${hit.id}?language=en-US`, token)]);
          const year = Number(String(d?.release_date || "").slice(0, 4)) || 0;
          if (ids?.imdb_id && okYear(year)) return { id: String(ids.imdb_id), name: d?.title || d?.original_title || en || "", year };
        }
      } catch (e) {
        errs.push("TMDB 暫時讀不到");
      }
      return null;
    })();
    const first = await Promise.race([viaTmdb, delay(2500).then(() => "slow")]);
    if (first && first !== "slow") return first;
    return await viaImdb || await viaTmdb;
  }
  var rtSlug = (name) => name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  async function rtPage(url) {
    const r = await get(url);
    if (!r.ok) return null;
    const page = r.body;
    const j = (page.match(/<script[^>]*id="media-scorecard-json"[^>]*>([\s\S]*?)<\/script>/) || [])[1];
    if (!j) return null;
    const d = JSON.parse(j);
    const pct = (x) => x && /\d/.test(String(x.scorePercent || "")) ? Number(String(x.scorePercent).replace(/\D/g, "")) : -1;
    const ld = (page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1];
    let name = "", year = 0;
    try {
      const o = ld ? JSON.parse(ld) : {};
      const m = String(o.name || "").match(/^(.*?)\s*\((\d{4})\)\s*$/);
      name = m ? m[1] : String(o.name || "");
      year = m ? Number(m[2]) : Number(String(o.dateCreated || "").slice(0, 4)) || 0;
    } catch (_) {
    }
    return { critics: pct(d.criticsScore), certified: !!d.criticsScore?.certified, audience: pct(d.audienceScore), hot: !!d.audienceScore?.certified, avg: Number(d.audienceScore?.averageRating) || 0, count: String(d.audienceScore?.bandedRatingCount || "").slice(0, 60), cavg: Number(d.criticsScore?.averageRating) || 0, ccount: Number(d.criticsScore?.reviewCount || d.criticsScore?.ratingCount) || 0, name, year };
  }
  var normEn = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  var rtScores = (url) => rtPage(url);
  async function rtFind(name, year) {
    const okYear = (y) => !year || !y || Math.abs(y - year) <= 1;
    const okName = (n) => !n || normEn(n) === normEn(name) || normEn(n).startsWith(normEn(name));
    const slug = rtSlug(name);
    if (slug) {
      const urls = [`https://www.rottentomatoes.com/m/${slug}`, ...year ? [`https://www.rottentomatoes.com/m/${slug}_${year}`] : []];
      const pages = await Promise.all(urls.map((u) => rtPage(u).catch(() => null)));
      for (const i of pages.length > 1 ? [1, 0] : [0]) {
        const s2 = pages[i];
        if (s2 && okYear(s2.year) && okName(s2.name)) return { url: urls[i], s: s2 };
      }
    }
    const html = await getText(`https://www.rottentomatoes.com/search?search=${encodeURIComponent(name)}`);
    const list = [];
    for (const m of html.matchAll(/<search-page-media-row([\s\S]*?)<\/search-page-media-row>/g)) {
      const b = m[1];
      const url = (b.match(/href="(https:\/\/www\.rottentomatoes\.com\/m\/[^"]+)"[^>]*slot="title"/) || b.match(/href="(https:\/\/www\.rottentomatoes\.com\/m\/[^"]+)"/) || [])[1];
      if (!url) continue;
      const t = (b.match(/slot="title"[^>]*>\s*([^<]+?)\s*</) || [])[1] || "";
      list.push({ year: Number((b.match(/release-year="(\d*)"/) || [])[1] || 0), url, title: t.replace(/&amp;/g, "&").replace(/&#39;/g, "'") });
    }
    const pick = list.find((x) => normEn(x.title) === normEn(name) && okYear(x.year)) || list.find((x) => year && Math.abs(x.year - year) <= 1 && normEn(x.title).includes(normEn(name)));
    if (!pick) return null;
    const s = await rtPage(pick.url);
    return s ? { url: pick.url, s } : null;
  }
  var ratingsOfIdent = (who) => findRatings("", void 0, void 0, who);
  async function findRatings(title, en, slug, known, mustYear = 0) {
    const out = {};
    const errs = [];
    const who = known || await identify(title, en, errs, mustYear || await atYearHint(title, slug, en));
    if (!who) {
      out.err = errs.join("；") || "IMDb 上找不到這部片";
      return out;
    }
    const imdbJob = (async () => {
      const url = `https://www.imdb.com/title/${who.id}/`;
      try {
        const r2 = await platform().fetchText(`https://p.media-imdb.com/static-content/documents/v1/title/${who.id}/ratings%3Fjsonp=imdb.rating.run:imdb.api.title.ratings/data.json`, { "User-Agent": UA });
        const j = JSON.parse(r2.body.replace(/^[^{]*/, "").replace(/\)\s*$/, ""));
        if (j?.resource) {
          const score2 = Number(j.resource.rating) || 0;
          if (score2) out.imdb = { score: score2, votes: Number(j.resource.ratingCount) || 0, url };
          return;
        }
      } catch (_) {
      }
      const q = `{ title(id:"${who.id}"){ ratingsSummary{aggregateRating voteCount} } }`;
      const r = await platform().fetchText(`${IMDB_GQL}?query=${encodeURIComponent(q)}`, {
        "User-Agent": UA,
        "content-type": "application/json",
        "x-imdb-client-name": "imdb-web-next-localized",
        Referer: "https://www.imdb.com/"
      });
      if (r.status < 200 || r.status >= 300) throw new Error("status " + r.status);
      const t = JSON.parse(r.body)?.data?.title;
      const score = Number(t?.ratingsSummary?.aggregateRating) || 0;
      if (score) out.imdb = { score, votes: Number(t.ratingsSummary.voteCount) || 0, url };
    })().catch(() => errs.push("IMDb 評分暫時讀不到"));
    const rtJob = (async () => {
      if (!who.name) return;
      const f = await rtFind(who.name, who.year);
      if (!f) return;
      if (f.s.critics >= 0) out.tomato = { score: f.s.critics, certified: f.s.certified, url: f.url, ...f.s.cavg ? { avg: f.s.cavg } : {}, ...f.s.ccount ? { count: f.s.ccount } : {} };
      if (f.s.audience >= 0) out.popcorn = { score: f.s.audience, url: f.url, ...f.s.hot ? { certified: true } : {}, ...f.s.avg ? { avg: f.s.avg } : {}, ...f.s.count ? { count: f.s.count } : {} };
    })().catch(() => errs.push("爛番茄暫時讀不到"));
    await Promise.all([imdbJob, rtJob]);
    if (errs.length) out.err = errs.join("；");
    return out;
  }
  var ratingsMem = {};
  function yearRatingByTitle(yr, normed) {
    let best = null, bestN = -1, bestYear = "";
    for (const key of Object.keys(yr.ratings)) {
      if (!key.startsWith(normed + "|") || key.length !== normed.length + 5) continue;
      const r = yr.ratings[key], y = key.slice(-4);
      const n = (r.i ? 1 : 0) + (r.t !== void 0 ? 1 : 0) + (r.p !== void 0 ? 1 : 0);
      if (n > bestN || n === bestN && y > bestYear) {
        best = r;
        bestN = n;
        bestYear = y;
      }
    }
    return best;
  }
  function ratingsFromYear(r) {
    const out = {};
    const rt = r.u ? `https://www.rottentomatoes.com/m/${r.u}` : "";
    if (r.m && r.tm) out.tmdb = { score: r.m, votes: r.mn || 0, url: `https://www.themoviedb.org/movie/${r.tm}` };
    if (r.i && r.id) out.imdb = { score: r.i, votes: r.v || 0, url: `https://www.imdb.com/title/${r.id}/` };
    if (r.t !== void 0 && rt) out.tomato = { score: r.t, certified: !!r.c, url: rt, ...r.ta ? { avg: r.ta } : {}, ...r.tn ? { count: r.tn } : {} };
    if (r.p !== void 0 && rt) out.popcorn = { score: r.p, url: rt, ...r.h ? { certified: true } : {}, ...r.pa ? { avg: r.pa } : {}, ...r.pn ? { count: r.pn + " Ratings" } : {} };
    return out;
  }
  async function strictYear(title, release) {
    const yy = release && /\d{4}/.test(release) ? Number(release.slice(0, 4)) : 0;
    if (!yy || isReissue(title)) return 0;
    const yr = yearRatingsLatest || await Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]);
    return yr && yr.miss && yr.miss[yearRatingKey(title, release)] ? yy : 0;
  }
  var TMDB_FEW = 50;
  var tmdbFew = (votes) => (votes || 0) < TMDB_FEW;
  async function withTmdb(r, title, release) {
    if (!r || r.tmdb) return r;
    const tt = (x) => (x && x.imdb && x.imdb.url.match(/tt\d+/) || [""])[0];
    const mine = tt(r);
    const me = await metaOf(title, release).catch(() => null);
    if (me && me.r && me.r.tmdb) {
      const id = me.im && me.im.id || tt(me.r);
      return !mine || !id || mine === id ? { ...r, tmdb: me.r.tmdb } : r;
    }
    const yr = yearRatingsLatest || await Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]);
    const rec = yr && release && /\d{4}/.test(release) ? yr.ratings[yearRatingKey(title, release)] : null;
    if (rec && rec.m && rec.tm && (!mine || !rec.id || mine === rec.id)) return { ...r, tmdb: { score: rec.m, votes: rec.mn || 0, url: `https://www.themoviedb.org/movie/${rec.tm}` } };
    const oi = officialIdents[communityKey(title)];
    return oi && oi.m && oi.tm && mine && oi.id === mine ? { ...r, tmdb: { score: oi.m, votes: oi.mn || 0, url: `https://www.themoviedb.org/movie/${oi.tm}` } } : r;
  }
  function movieRatings(title, en, slug, release) {
    title = filmTitle(title);
    if (isMono(title)) return Promise.resolve({});
    if (comboIs(title)) return Promise.resolve({});
    if (!release) release = releaseOf(title) || void 0;
    const k = normTitle(title);
    const yy = release && /\d{4}/.test(release) ? release.slice(0, 4) : "";
    const yk = yy ? k + "|" + yy : k;
    return ratingsMem[yk] ||= (async () => {
      const read = () => {
        try {
          return JSON.parse(cacheGet("ratings.json") || "{}") || {};
        } catch (_) {
          return {};
        }
      };
      const hit = read()[yk];
      const has = (x) => !!(x.imdb || x.tomato || x.popcorn);
      const io = await identOver(title, release);
      if (io) {
        if (hit && hit.v === RATINGS_V && hit.ident === io.id && Date.now() - hit.at < 864e5) return hit;
        const sm = await metaOf(title, release);
        const smId = sm && sm.r && sm.ra ? (String(sm.r.imdb && sm.r.imdb.url || "").match(/tt\d+/) || [""])[0] || sm.im && sm.im.id || "" : "";
        if (sm && sm.r && smId === io.id) return sm.r;
        const r2 = await findRatings("", void 0, void 0, { id: io.id, name: io.name, year: io.year });
        if (!r2.err || has(r2)) {
          const all = read();
          const { err: _e, ...keep } = r2;
          all[yk] = { ...keep, at: Date.now(), v: RATINGS_V, ident: io.id };
          cacheSet("ratings.json", JSON.stringify(all));
        }
        return r2;
      }
      if (catalogHit(title, release)) return {};
      const me = await metaOf(title, release);
      if (hit && !hit.ident && hit.v === RATINGS_V && Date.now() - hit.at < (has(hit) ? 7 : 1) * 864e5 && !(me && me.r && me.ra && me.ra > hit.at)) return hit;
      if (me && me.r && me.ra) return me.r;
      if (!me) {
        const yr = yearRatingsLatest || await Promise.race([loadYearRatings().catch(() => null), delay(1500).then(() => null)]);
        const rec = yr ? yy && yr.ratings[yearRatingKey(title, release)] || yearRatingByTitle(yr, k) : null;
        if (rec) return ratingsFromYear(rec);
      }
      const oi = officialIdents[communityKey(title)];
      const r = oi && oi.id ? await findRatings("", void 0, void 0, { id: oi.id, name: oi.n || "", year: oi.y || 0 }) : await findRatings(title, en, slug, void 0, await strictYear(title, release));
      if (!r.err || has(r)) {
        const all = read();
        for (const [key, v] of Object.entries(all)) if (Date.now() - v.at > 7 * 864e5) delete all[key];
        const { err: _e, ...keep } = r;
        all[yk] = { ...keep, at: Date.now(), v: RATINGS_V };
        cacheSet("ratings.json", JSON.stringify(all));
      }
      return r;
    })().then((r) => withTmdb(r, title, release));
  }
  var RATINGS_V = 6;
  function tomatoTier(score, certified) {
    return score < 60 ? "bad" : certified ? "good" : "mid";
  }
  var popcornTier = (score, certified) => score < 60 ? "bad" : certified ? "good" : "mid";
  var popcornLabel = (score, certified) => score < 60 ? "冷掉" : certified ? "認證熱門" : "熱門";
  var popcornCount = (s) => String(s || "").replace(/\s*(Verified\s+)?Ratings?/i, " 人評").replace(/Fewer than\s*/i, "不到 ").trim();
  var votesShort = (n) => n >= 1e4 ? `${Number((n / 1e4).toFixed(1))} 萬` : n.toLocaleString("en-US");
  var popcornShort = (s) => popcornCount(s).replace(/\s*人評$/, "").replace(/[\d,]+/, (t) => votesShort(Number(t.replace(/,/g, ""))));
  var IMDB_FEW = 500;
  function rateNotes(r, kind) {
    const j = (...a) => a.filter(Boolean).join("・");
    if (kind === "imdb" || kind === "tmdb") {
      const x2 = r[kind];
      return !x2 ? [] : [j(x2.votes ? `${x2.votes.toLocaleString("en-US")} 人評` : "", x2.votes && (kind === "tmdb" ? tmdbFew(x2.votes) : x2.votes < IMDB_FEW) ? "評分人數少" : "")].filter(Boolean);
    }
    if (kind === "tomato") {
      const x2 = r.tomato, n = x2?.count ? `${x2.count.toLocaleString("en-US")} 則` : "";
      return !x2 ? [] : [j(`${x2.score}% 的影評給好評`, x2.certified ? "認證新鮮" : ""), x2.avg ? j(`影評平均 ${x2.avg}／10`, n) : n && `${n}影評`].filter(Boolean);
    }
    const x = r.popcorn;
    return !x ? [] : [j(`${x.score}% 的觀眾喜歡`, x.certified ? "認證熱門" : ""), j(x.avg ? `觀眾平均 ${x.avg}／5` : "", popcornCount(x.count))].filter(Boolean);
  }
  var tomatoLabel = (score, certified) => score < 60 ? "腐爛" : certified ? "認證新鮮" : "新鮮";
  function tmdbTier(v) {
    return v >= 7 ? "good" : v >= 4 ? "mid" : "bad";
  }
  function ratingTier(kind, v) {
    const x = kind === "imdb" ? v * 10 : v;
    return x >= 75 ? "good" : x >= 60 ? "mid" : "bad";
  }
  var SITE_URL = "https://movietimetw.com";
  var ABOUT_URL = SITE_URL + "/about/";
  var PRIVACY_URL = SITE_URL + "/privacy/";
  var TERMS_URL = SITE_URL + "/terms/";
  var COMMUNITY_API = "https://ratings.movietimetw.com";
  var REVIEW_TAGS = [
    { group: "推薦程度", single: true, tags: [{ id: "stream", label: "等串流就好" }, { id: "cinema", label: "值得進戲院" }, { id: "again", label: "想二刷" }] },
    { group: "亮點", max: 3, tags: [{ id: "story", label: "劇情", say: "劇情精彩" }, { id: "cast", label: "演員", say: "演員出色" }, { id: "visual", label: "畫面", say: "畫面好看" }, { id: "music", label: "配樂", say: "配樂好聽" }, { id: "pace", label: "節奏", say: "節奏很棒" }, { id: "ending", label: "結局有力" }] },
    { group: "氛圍", max: 3, tags: [
      { id: "funny", label: "好笑" },
      { id: "tears", label: "催淚" },
      { id: "brainy", label: "燒腦" },
      { id: "tense", label: "緊張" },
      { id: "healing", label: "療癒" },
      { id: "heavy", label: "沉重" },
      { id: "hype", label: "熱血" },
      { id: "romance", label: "浪漫" },
      { id: "scary", label: "恐怖" },
      { id: "warm", label: "溫馨" },
      { id: "bleak", label: "壓抑" },
      { id: "rush", label: "爽快" },
      { id: "puzzled", label: "困惑" }
    ] },
    { group: "觀影提醒", tags: [{ id: "credits", label: "有片尾彩蛋" }, { id: "prequel", label: "建議先看前作" }, { id: "bigscreen", label: "適合大銀幕" }, { id: "nokids", label: "不適合小孩" }, { id: "long", label: "片長有感" }] }
  ];
  var REVIEW_TAGS_MAX = 12;
  var reviewTagsFull = (id) => {
    const g = REVIEW_TAGS.find((x) => x.tags.some((t) => t.id === id));
    return g && g.max ? `「${g.group}」最多選 ${g.max} 個，先取消一個再選` : "選太多了，先取消一個再選";
  };
  var REVIEW_TAGS_NOTE = "推薦程度選一個，亮點、氛圍各最多 3 個。只有這些選項，不會有劇透。";
  var TAG_LABEL = {};
  for (const g of REVIEW_TAGS) for (const t of g.tags) TAG_LABEL[t.id] = t.label;
  var reviewTagLabel = (id) => TAG_LABEL[id] || "";
  function reviewTagsToggle(mine, id) {
    if (mine.indexOf(id) >= 0) return mine.filter((x) => x !== id);
    const g = REVIEW_TAGS.find((x) => x.tags.some((t) => t.id === id));
    const rest = g && g.single ? mine.filter((x) => !g.tags.some((t) => t.id === x)) : mine;
    if (g && g.max && rest.filter((x) => g.tags.some((t) => t.id === x)).length >= g.max) return null;
    return rest.length >= REVIEW_TAGS_MAX ? null : [...rest, id];
  }
  function reviewTagSay(id) {
    for (const g of REVIEW_TAGS) {
      const t = g.tags.find((x) => x.id === id);
      if (t) return t.say || t.label;
    }
    return reviewTagLabel(id);
  }
  function topReviewTags(c, max = 4) {
    if (!c || c.n < COMMUNITY_MIN || !c.tags) return [];
    return Object.keys(c.tags).map((id) => ({ id, label: reviewTagSay(id), n: Number(c.tags[id]) || 0, pct: Math.round((Number(c.tags[id]) || 0) / c.n * 100) })).filter((t) => t.label && t.n >= 2).sort((a, b) => b.n - a.n || a.id.localeCompare(b.id)).slice(0, max);
  }
  function deviceId() {
    const ok = (x) => !!x && /^[A-Za-z0-9_-]{16,64}$/.test(x);
    const saved = cacheGet("device-id.txt");
    if (ok(saved)) return saved;
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let id = "";
    for (let i = 0; i < 24; i++) id += chars[Math.floor(Math.random() * chars.length)];
    cacheSet("device-id.txt", id);
    return id;
  }
  var communityKey = (title) => isTv(title) ? title : normTitle(baseTitle(title)).slice(0, 120);
  var siteBase = "";
  function setSiteBase(origin) {
    siteBase = /^https?:\/\//.test(origin) ? origin : "";
  }
  var siteApi = () => siteBase || SITE_URL;
  var accountToken = null;
  function setAccount(fn) {
    accountToken = fn;
  }
  var signedIn = () => !!(accountToken && accountToken());
  var OFFLINE = "連不上網路";
  var isOffline = (e) => new RegExp(OFFLINE + "|failed to fetch|load failed|networkerror|network connection", "i").test(String(e?.message || e));
  async function sendText(url, headers, opts) {
    try {
      return await platform().fetchText(url, headers, opts);
    } catch (_) {
      throw new Error(OFFLINE);
    }
  }
  async function socialCall(op, body = {}) {
    const token = accountToken ? accountToken() : "";
    if (FID_OPS[op] && typeof body.m === "string" && !body.fid) {
      const fid = await fidForKey(body.m).catch(() => "");
      if (fid) body = { ...body, fid };
    }
    body = tvOut({ ...body, tv: 1 });
    const r = await sendText(`${siteApi()}/api/social/${op}`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify(token ? { token, ...body } : { d: deviceId(), ...body }) });
    let data = null;
    try {
      data = JSON.parse(r.body);
    } catch (_) {
    }
    return { status: r.status, data };
  }
  var SOCIAL_ERR = {
    "not signed in": "登入已經失效，請重新登入",
    "need name": "先取一個暱稱，朋友才知道是誰邀請的",
    busy: "伺服器暫時忙不過來，請稍後再試",
    "too many": "操作太頻繁，請稍後再試",
    "bad handle": "社群帳號只要填帳號名稱（英文、數字、底線、句點）",
    "bad name": "暱稱要 2～16 個字，只能用中英文、數字和底線",
    "name taken": "這個暱稱有人用了，換一個",
    "rename later": "暱稱 14 天內只能改一次",
    "too many avatars": "今天換太多次頭像了（每天 5 次）",
    "too many stubs": "今天回報太多次了，明天再回報",
    "in use": "現在用的這張不能移除，先換一張再移除",
    "avatar gone": "這張照片已經不在了",
    "bad photo": "這張照片不能用，請重新上傳",
    "private": "對方沒有公開個人頁",
    "not found": "找不到這個帳號",
    "too many follows": "追蹤的人數到上限了",
    "bad date": "日期不對（不能是未來的日期）",
    "bad emoji": "頭像只能放一個表情符號",
    "too many gifts": "特典記到上限了（一部片 20 張、總共 500 張）",
    "no links": "名稱和影城不能放網址或帳號",
    "bad url": "請貼 Threads 文章的連結（在文章按分享 → 複製連結）",
    "bad week": "年份、週次或版本不對",
    "forbidden": "只有管理員可以操作",
    "list gone": "這份片單看不到了",
    "no name": "還沒取名稱",
    "too long": "名稱最多 30 個字、介紹最多 200 個字",
    "no films": "至少要有一部電影",
    "too many films": "一份片單最多 100 部",
    "too many lists": "最多 30 份片單，先刪掉用不到的",
    "own list": "這是你自己的片單",
    "no profile": "先取一個暱稱",
    "bad bio": "自我介紹最多 80 個字，不能放連結或聯絡方式"
  };
  async function social(op, body = {}) {
    const r = await socialCall(op, body);
    if (r.status !== 200 || !r.data) {
      const why = String(r.data && r.data.error || "");
      throw new Error(SOCIAL_ERR[why] || (/[\u4e00-\u9fff]/.test(why) ? why : "暫時連不上，請稍後再試"));
    }
    if (entryHook && typeof body.m === "string" && body.m && (op === "entry" && r.data.entry || op === "vote" && Number(body.s) > 0 || op === "note-add")) {
      try {
        entryHook(body.m, String(body.title || ""), typeof body.sn === "number" ? body.sn : void 0);
      } catch (_) {
      }
    }
    return tvIn(r.data);
  }
  function tvIn(x, depth = 0) {
    if (!x || typeof x !== "object" || depth > 8) return x;
    if (Array.isArray(x)) {
      for (const v of x) tvIn(v, depth + 1);
      return x;
    }
    const o = x, k = isTv(o.k) ? o.k : isTv(o.m) ? o.m : "";
    if (k) {
      for (const f of ["title", "t"]) if (typeof o[f] === "string" && o[f] && !isTv(o[f])) {
        tvNote({ id: tvId(k), t: o[f] });
        o[f] = k;
      }
    }
    for (const key of Object.keys(o)) if (o[key] && typeof o[key] === "object") tvIn(o[key], depth + 1);
    return x;
  }
  function tvOut(x, depth = 0) {
    if (!x || typeof x !== "object" || depth > 6) return x;
    if (Array.isArray(x)) return x.map((v) => tvOut(v, depth + 1));
    const o = x, out = {}, k = String(isTv(o.k) ? o.k : isTv(o.m) ? o.m : "");
    for (const key of Object.keys(o)) out[key] = (key === "title" || key === "t") && k && isTv(o[key]) ? shownTitle(k) : tvOut(o[key], depth + 1);
    return out;
  }
  var entryHook = null;
  var onEntryWrite = (f) => {
    entryHook = f;
  };
  var profileSkipped = () => cacheGet("profile-skip.txt") === "1";
  var setProfileSkipped = (on) => cacheSet("profile-skip.txt", on ? "1" : "");
  var INVITE_KEEP = 30 * 864e5;
  var INVITE_CODE = /^[a-z0-9]{7}$/;
  var inviteHeld = () => {
    const [c, at] = String(cacheGet("invite.txt") || "").split("|");
    return INVITE_CODE.test(c) && Date.now() - Number(at) < INVITE_KEEP ? c : "";
  };
  var inviteHold = (code) => cacheSet("invite.txt", code ? `${code}|${Date.now()}` : "");
  var WATCH_HOW = [{ id: "cinema", label: "電影院" }, { id: "second", label: "二輪電影院" }, { id: "stream", label: "串流" }];
  var howLabel = (how) => WATCH_HOW.filter((h) => (how || []).indexOf(h.id) >= 0).map((h) => h.label).join("、");
  function viewingsOf(e) {
    if (!e) return [];
    if (e.vs && e.vs.length) return e.vs;
    return e.seen || e.loc || (e.w || []).length || (e.how || []).length ? [{ seen: e.seen || "?", loc: e.loc, w: (e.w || []).map((u) => ({ name: u.name, color: u.color, emoji: u.emoji, ph: u.ph })) }] : [];
  }
  var POST_IMGS = 4;
  var STREAMS = ["Netflix", "Disney+", "HBO Max", "Apple TV+", "Prime Video", "CATCHPLAY+", "MyVideo", "friDay 影音", "Hami Video", "公視+"];
  var STREAM_MARK = {
    "Netflix": { t: "N", bg: "#000", fg: "#e50914" },
    "Disney+": { t: "D+", bg: "#0b1a4a", fg: "#fff" },
    "HBO Max": { t: "max", bg: "#000", fg: "#fff" },
    "Apple TV+": { t: "tv+", bg: "#000", fg: "#fff" },
    "Prime Video": { t: "prime", bg: "#00a8e1", fg: "#fff" },
    "CATCHPLAY+": { t: "CP+", bg: "#111", fg: "#ff5f00" },
    "MyVideo": { t: "My", bg: "#e4002b", fg: "#fff" },
    "friDay 影音": { t: "fri", bg: "#ff7a00", fg: "#fff" },
    "Hami Video": { t: "Hami", bg: "#6f2da8", fg: "#fff" },
    "公視+": { t: "公視", bg: "#d7000f", fg: "#fff" },
    "LiTV": { t: "LiTV", bg: "#e60012", fg: "#fff" }
  };
  var APP_ICON = "https://is1-ssl.mzstatic.com/image/thumb/";
  var STREAM_ICON = {
    "MyVideo": APP_ICON + "Purple211/v4/1c/42/a8/1c42a853-9031-6420-6242-840400320c7d/AppIcon-0-0-1x_U007emarketing-0-11-0-0-85-220.png/100x100bb.jpg",
    "friDay 影音": APP_ICON + "Purple221/v4/7e/29/24/7e292447-bcbe-0b21-7d6e-7fbd3eba39cb/AppIcon-0-0-1x_U007emarketing-0-7-0-85-220.png/100x100bb.jpg",
    "LiTV": APP_ICON + "Purple211/v4/0b/03/ad/0b03add8-cc9d-10df-78d1-6547cd8148b7/LiTV_App_Icon-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/100x100bb.jpg",
    "Hami Video": APP_ICON + "Purple211/v4/7c/bb/f0/7cbbf0e3-6ede-0a50-ca26-1c619fad8f72/AppIcon-1x_U007emarketing-0-8-0-85-220-0.png/100x100bb.jpg"
  };
  var locOf = (e) => !e ? "" : e.loc ? e.loc : (e.how || []).length ? "h|" + (WATCH_HOW.find((w) => e.how.indexOf(w.id) >= 0) || WATCH_HOW[0]).id : "";
  var locBody = (loc) => loc.startsWith("h|") ? { loc: "", how: [loc.slice(2)] } : { loc, how: loc.startsWith("c|") ? ["cinema"] : loc.startsWith("s|") ? ["stream"] : [] };
  var locText = (loc) => loc.startsWith("h|") ? howLabel([loc.slice(2)]) : loc.slice(2);
  var placeLabel = (e) => e.loc ? e.loc.slice(2) : howLabel(e.how);
  function withLabel(e) {
    const names = (e.w || []).map((x) => x.name), n = e.wn || 0;
    return names.length ? `跟 ${names.join("、")}${n ? ` 及其他 ${n} 位片友` : ""}` : n ? `跟 ${n} 位片友` : "";
  }
  function yearCardYear() {
    const t = todayTPE(), m = t.slice(5, 7), y = Number(t.slice(0, 4));
    return m === "12" ? y : m === "01" ? y - 1 : 0;
  }
  var noticeMem = null;
  var useSent = {};
  function useEvent(e) {
    if (Date.now() - (useSent[e] || 0) < 3e4) return;
    useSent[e] = Date.now();
    try {
      const token = accountToken ? accountToken() : "";
      platform().fetchText(`${siteApi()}/api/push/use`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify(token ? { e, token } : { e }) }).catch(() => null);
    } catch (_) {
    }
  }
  var useQueue = [];
  var useTimer = null;
  function queueUse(es) {
    for (const e of es) if (useQueue.indexOf(e) < 0) useQueue.push(e);
    if (useTimer || !useQueue.length) return;
    try {
      useTimer = globalThis.setTimeout(flushUse, 4e3);
    } catch (_) {
      flushUse();
    }
  }
  function takeUse() {
    if (useTimer) {
      try {
        globalThis.clearTimeout(useTimer);
      } catch (_) {
      }
      useTimer = null;
    }
    return useQueue.splice(0, useQueue.length).slice(0, 8);
  }
  function flushUse() {
    const es = takeUse();
    if (!es.length) return;
    try {
      const token = accountToken ? accountToken() : "";
      platform().fetchText(`${siteApi()}/api/push/use`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify(token ? { es, token } : { es }) }).catch(() => null);
    } catch (_) {
    }
  }
  function loadNotice() {
    if (noticeMem && Date.now() - noticeMem.at < 30 * 6e4) return noticeMem.job;
    const job = (async () => {
      const token = accountToken ? accountToken() : "";
      const es = takeUse();
      const r = await platform().fetchText(`${siteApi()}/api/push/notice`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ ...token ? { token } : {}, ...es.length ? { es } : {} }) });
      const n = r.status === 200 ? JSON.parse(r.body).notice : null;
      return n && n.id && n.title ? { id: Number(n.id), title: String(n.title), body: String(n.body || ""), url: String(n.url || "/"), ...n.fav ? { fav: 1 } : {} } : null;
    })().catch(() => null);
    noticeMem = { at: Date.now(), job };
    return job;
  }
  var usageDay = () => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  function useOpenPing(app, plat) {
    try {
      const e = `o${plat}-${app ? "app" : "web"}`, mark = usageDay() + "|" + e;
      if (cacheGet("open-ping.txt") === mark) return;
      cacheSet("open-ping.txt", mark);
      queueUse([e]);
    } catch (_) {
    }
  }
  function useVerPing(plat, ver) {
    try {
      const v = String(ver || "").replace(/\s/g, "");
      if (!/^\d[\d.]{0,11}(\(\d{1,8}\))?$/.test(v)) return;
      const e = `v:${plat}:${v}`, mark = usageDay() + "|" + e;
      if (cacheGet("ver-ping.txt") === mark) return;
      cacheSet("ver-ping.txt", mark);
      queueUse([e]);
    } catch (_) {
    }
  }
  function useWebPing(plat, ver) {
    try {
      if (!/^20\d\d\.\d\d\.\d\d-\d{4}$/.test(ver)) return;
      const e = `w:${plat}:${ver}`, mark = usageDay() + "|" + e;
      if (cacheGet("web-ping.txt") === mark) return;
      cacheSet("web-ping.txt", mark);
      queueUse([e]);
    } catch (_) {
    }
  }
  function canLive(plat, ver) {
    if (plat === "s") return Number((/\((\d+)\)$/.exec(ver) || [])[1] || 0) >= 190;
    const a = ver.split(".").map(Number), b = [1, 1, 64];
    for (let i = 0; i < 3; i++) if ((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
    return true;
  }
  async function useAppFirst(plat, kind) {
    try {
      const r = await platform().fetchText(`${siteApi()}/api/push/use`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ e: `${kind}-${plat}` }) });
      return r.status === 200 && !!JSON.parse(r.body).ok;
    } catch (_) {
      return false;
    }
  }
  function useFullPing(plat) {
    try {
      const e = `lsfull-${plat}`, mark = usageDay() + "|" + e;
      if (cacheGet("full-ping.txt") === mark) return;
      cacheSet("full-ping.txt", mark);
      queueUse([e]);
    } catch (_) {
    }
  }
  function useFavPing(s) {
    try {
      const es = [s.favorites.length ? "favc" : "", (s.favMovies || []).length ? "favm" : "", (s.favPeople || []).length ? "favp" : "", (s.favIssuers || []).length ? "favi" : ""].filter(Boolean);
      const mark = usageDay() + "|" + es.join(",");
      if (!es.length || cacheGet("fav-ping.txt") === mark) return;
      cacheSet("fav-ping.txt", mark);
      queueUse(es);
    } catch (_) {
    }
  }
  async function loadDataStatus() {
    const r = await sendText(`${siteApi()}/api/data-status`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: "{}" });
    if (r.status !== 200) throw new Error("讀不到更新狀況（" + r.status + "）");
    const d = JSON.parse(r.body);
    const flows = {};
    for (const f of Array.isArray(d.flows) ? d.flows : []) if (f && typeof f.id === "string") flows[f.id] = f;
    return { at: Number(d.at) || Date.now(), flows };
  }
  var MAC_STATE = { use: "使用中", trial: "試用中", miss: "沒存到", block: "被擋了", wrong: "存錯頁", old: "太久沒更新" };
  async function loadMacStatus() {
    const d = JSON.parse(await getText(SHOWTIMES_URL.replace(/showtimes\.json$/, `mac-status.json?t=${Date.now()}`)));
    if (!d || !Array.isArray(d.rows)) throw new Error("還沒有抓取狀況（資料流程跑過一次才會有）");
    return d;
  }
  function clockLabel(at) {
    if (!at) return "還沒有紀錄";
    const p = (n) => String(n).padStart(2, "0");
    const d = new Date(at + 8 * 36e5), day = `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`, hm = `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
    return day === todayTPE() ? `今天 ${hm}` : `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${hm}`;
  }
  function dataFlowHealth(f, st) {
    if (!st || st.error !== void 0 || !st.ok) return "unknown";
    if (flowLate(f, st.ok, Date.now())) return "late";
    return st.last && /^(failure|timed_out|startup_failure)$/.test(st.last.state) ? "fail" : "ok";
  }
  function agoLabel(at) {
    const m = Math.floor((Date.now() - at) / 6e4);
    if (m < 1) return "剛剛";
    if (m < 60) return `${m} 分鐘`;
    if (m < 60 * 24) return `${Math.floor(m / 60)} 小時`;
    if (m < 60 * 24 * 30) return `${Math.floor(m / 1440)} 天`;
    return noteDate(at);
  }
  var PROFILE_COLORS = [
    { id: "blue", hex: "#0a84ff" },
    { id: "green", hex: "#30b158" },
    { id: "orange", hex: "#ff9f0a" },
    { id: "red", hex: "#ff453a" },
    { id: "purple", hex: "#bf5af2" },
    { id: "pink", hex: "#ff375f" },
    { id: "teal", hex: "#40c8e0" },
    { id: "gray", hex: "#8e8e93" }
  ];
  var profileColor = (id) => /^#[0-9a-f]{6}$/i.test(String(id || "")) ? String(id) : (PROFILE_COLORS.find((c) => c.id === id) || PROFILE_COLORS[0]).hex;
  function profileInk(id) {
    const h = profileColor(id);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    return (r * 299 + g * 587 + b * 114) / 1e3 > 170 ? "#1c1c1e" : "#fff";
  }
  var PROFILE_EMOJI = ["🎬", "🍿", "🎞️", "🎥", "⭐", "🌙", "👻", "🐱", "🐶", "🦊", "🐼", "🐧", "😎", "🤓", "🥹", "🫠"];
  var seenLabel = (seen) => !seen ? "" : seen === "?" ? "看過" : `${seen.replace(/-/g, "/")} 看過`;
  async function adoptRatings() {
    const all = readMyVotes();
    const keys = Object.keys(all).filter((k) => all[k] && all[k].s > 0).map((k) => ({ k, title: all[k].title || k }));
    let n = 0;
    for (let i = 0; i < keys.length; i += 20) {
      const part = keys.slice(i, i + 20), fids = await fidsFor(part.map((x) => x.k)).catch(() => ({}));
      const r = await socialCall("adopt", { d: deviceId(), keys: part.map((x) => fids[x.k] ? { ...x, fid: fids[x.k] } : x) });
      if (r.status !== 200) break;
      n += r.data && r.data.adopted || 0;
    }
    return n;
  }
  function forgetMyVotes() {
    cacheSet("my-votes10b.json", "{}");
    for (const k of Object.keys(communityMem)) delete communityMem[k];
    for (const k of Object.keys(notesMem)) delete notesMem[k];
  }
  var communityMem = {};
  function voteForget(k) {
    const all = readMyVotes();
    if (all[k]) {
      delete all[k];
      cacheSet("my-votes10b.json", JSON.stringify(all));
    }
    delete communityMem[k];
  }
  function communityCached(title) {
    return communityMem[dataKey(title)] || null;
  }
  var COMMUNITY_SUMMARY_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/community10.json";
  var summaryMem = null;
  var summaryAt = 0;
  var summaryNotes = {};
  var summaryTags = {};
  function loadSummary() {
    if (summaryMem && Date.now() - summaryMem.at < 3e5) return summaryMem.job;
    const job = (async () => {
      try {
        const r = await platform().fetchText(COMMUNITY_SUMMARY_URL + "?t=" + Math.floor(Date.now() / 3e5), { accept: "application/json" });
        if (r.status !== 200) return null;
        const data = JSON.parse(r.body);
        const m = data?.movies;
        if (m && typeof m === "object") summaryAt = Number(data.at) || 0;
        if (m && typeof m === "object" && data.tags && typeof data.tags === "object") summaryTags = data.tags;
        if (m && typeof m === "object" && data.notes && typeof data.notes === "object") summaryNotes = data.notes;
        return m && typeof m === "object" ? m : null;
      } catch (_) {
        return null;
      }
    })();
    summaryMem = { at: Date.now(), job };
    return job;
  }
  var loadCommunitySummary = () => loadSummary();
  var readMyVotes = () => {
    try {
      return JSON.parse(cacheGet("my-votes10b.json") || "{}") || {};
    } catch (_) {
      return {};
    }
  };
  function saveMyVote(k, c, fresh, title = "") {
    const all = readMyVotes();
    const keepTitle = title || all[k] && all[k].title || "";
    for (const [key, v] of Object.entries(all)) if (!v.s && Date.now() - v.at > 60 * 864e5) delete all[key];
    const t = c.myTags && c.myTags.length ? c.myTags : void 0;
    all[k] = fresh ? { s: c.mine, at: Date.now(), dist: c.dist, dat: Date.now(), t, tags: c.tags, nn: c.notes, nat: Date.now() } : { s: c.mine, at: Date.now(), t };
    if (keepTitle) all[k].title = keepTitle;
    cacheSet("my-votes10b.json", JSON.stringify(all));
  }
  var fromDist = (dist, mine) => {
    const d = Array.from({ length: 10 }, (_, i) => Number(dist[i]) || 0);
    const n = d.reduce((a, b) => a + b, 0);
    const sum = d.reduce((a, c, i) => a + c * (i + 1), 0);
    return { n, avg: n ? Math.round(sum / n * 10) / 10 : 0, dist: d, mine };
  };
  async function communityStats(title) {
    await dataReady();
    const k = dataKey(title);
    const hit = communityMem[k];
    if (hit && Date.now() - hit.at < 5e3) return { n: hit.n, avg: hit.avg, dist: hit.dist, mine: hit.mine, tags: hit.tags, myTags: hit.myTags, notes: hit.notes, og: hit.og };
    let mine = readMyVotes()[k];
    if (mine && Date.now() - mine.at < 30 * 864e5) {
      const summary = await loadSummary();
      mine = readMyVotes()[k] || mine;
      if (summary) {
        const newer = (t) => !!t && (summaryAt ? t > summaryAt : Date.now() - t < 45 * 6e4);
        const recent = !!(mine.dist && newer(mine.dat));
        const c2 = { ...fromDist(recent ? mine.dist : summary[k] || [], mine.s), tags: recent && mine.tags || summaryTags[k] || {}, myTags: mine.t || [], notes: typeof mine.nn === "number" && newer(mine.nat) ? mine.nn : summaryNotes[k] || 0 };
        communityMem[k] = { ...c2, at: Date.now() };
        return c2;
      }
    }
    const r = signedIn() ? await socialCall("stats", { m: k }).then((x) => ({ status: x.status, body: JSON.stringify(x.data) })) : await platform().fetchText(`${COMMUNITY_API}/v2/stats?m=${encodeURIComponent(k)}&d=${encodeURIComponent(deviceId())}`, { accept: "application/json" });
    if (r.status !== 200) throw new Error("片刻評分暫時讀不到");
    const c = JSON.parse(r.body);
    communityMem[k] = { ...c, at: Date.now() };
    saveMyVote(k, c, false);
    return c;
  }
  function isoWeek(date) {
    const d = /* @__PURE__ */ new Date(date + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    const y = d.getUTCFullYear();
    return { y, w: Math.ceil(((d.getTime() - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7) };
  }
  var bonusMem = null;
  var bonusBusy = null;
  var bonusMiss = 0;
  var bonusFetch = () => bonusBusy || (bonusBusy = socialCall("bonus").then((r) => {
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.list)) throw new Error("暫時讀不到");
    bonusMem = { at: Date.now(), list: r.data.list };
    cacheSet("bonus.json", JSON.stringify(bonusMem));
    return bonusMem.list;
  }).finally(() => {
    bonusBusy = null;
  }));
  async function bonusPosts(force = false) {
    if (force) return bonusFetch();
    if (!bonusMem) {
      try {
        const c = JSON.parse(cacheGet("bonus.json") || "null");
        if (c && Array.isArray(c.list)) bonusMem = c;
      } catch (_) {
      }
    }
    if (bonusMem) {
      if (Date.now() - bonusMem.at > 20 * 6e4) bonusFetch().catch(() => {
      });
      return bonusMem.list;
    }
    if (bonusMiss) {
      if (Date.now() - bonusMiss > 6e4) {
        bonusMiss = Date.now();
        bonusFetch().catch(() => {
        });
      }
      return [];
    }
    const got = await Promise.race([bonusFetch().catch(() => null), delay(1500).then(() => null)]);
    if (!got) bonusMiss = Date.now();
    return got || [];
  }
  async function bonusFor(date) {
    const { y, w } = isoWeek(date);
    const list = await bonusPosts().catch(() => []);
    return { w, posts: list.filter((p) => p.y === y && p.w === w).sort((a, b) => b.v - a.v) };
  }
  var GIFT_KINDS = [{ id: "poster", label: "海報", icon: "🖼" }, { id: "card", label: "小卡／票卡", icon: "🎫" }, { id: "other", label: "其他", icon: "🎁" }];
  var GIFT_SIZES = [{ id: "a3", label: "A3" }, { id: "a4", label: "A4" }, { id: "a5", label: "A5" }, { id: "b2", label: "B2" }, { id: "b3", label: "B3" }, { id: "b4", label: "B4" }, { id: "b5", label: "B5" }, { id: "other", label: "其他" }, { id: "unknown", label: "不確定" }];
  var GIFT_SIZE_CUSTOM = "x:";
  function giftSizeLabel(size) {
    const v = String(size || "");
    if (v.startsWith(GIFT_SIZE_CUSTOM)) return v.slice(GIFT_SIZE_CUSTOM.length);
    return v === "other" || v === "unknown" ? "" : (GIFT_SIZES.find((x) => x.id === v) || { label: "" }).label;
  }
  var GIFT_HALLS = [{ id: "", label: "不指定" }, { id: "std", label: "一般版" }, { id: "imax", label: "IMAX" }, { id: "4dx", label: "4DX" }, { id: "dolby", label: "Dolby" }, { id: "screenx", label: "ScreenX" }, { id: "other", label: "其他" }];
  var giftKind = (id) => GIFT_KINDS.find((x) => x.id === id) || GIFT_KINDS[GIFT_KINDS.length - 1];
  function giftLabel(g) {
    const base = g.kind === "poster" ? giftSizeLabel(g.size) ? `${giftSizeLabel(g.size)} 海報` : "海報" : g.kind === "card" ? "小卡／票卡" : "特典";
    const hall = GIFT_HALLS.find((x) => x.id && x.id === g.hall);
    return [g.name || base, hall ? hall.id === "std" ? "一般版" : hall.id === "other" ? "其他版本" : `${hall.label} 版` : ""].filter(Boolean).join("・");
  }
  var giftMine = (path) => /^https:\/\/i\.ibb\.co\/[\w./-]+$/.test(path || "");
  var giftImg = (path, size = "w342") => giftMine(path) ? path : TMDB_PATH.test(path) ? `https://image.tmdb.org/t/p/${size}${path}` : "";
  async function filmImdbId(title, release) {
    const r = await Promise.race([movieRatings(title, void 0, void 0, release).catch(() => null), delay(8e3).then(() => null)]);
    return (r && r.imdb && r.imdb.url.match(/tt\d{6,10}/) || [])[0] || "";
  }
  var STREAM_NAME = { "Disney Plus": "Disney+", "Amazon Prime Video": "Prime Video", Catchplay: "CATCHPLAY+", "PTS +": "公視+", "Apple TV": "Apple TV+", "Apple TV Store": "Apple TV" };
  var STREAM_HOW = { s: "sub", f: "free", r: "rent", b: "buy" };
  var STREAM_TW = [["hami", "Hami Video", (id) => `https://hamivideo.hinet.net/product/${id}.do?cs=2`], ["fri", "friDay 影音", (id) => `https://video.friday.tw/movie/detail/${id}`], ["litv", "LiTV", (id) => `https://www.litv.tv/movie/watch/${id}`]];
  var loadStreamsTw = () => loadServed("streams-tw", FESTIVAL_URL.replace(/festival\.json$/, "streams-tw.json"), 24 * 400, (x) => !!x.hami && !!x.fri).catch(() => null);
  function streamsLocal(d, tm) {
    return STREAM_TW.flatMap(([k, name, url]) => {
      const o = d[k], x = o && Object.prototype.hasOwnProperty.call(o, String(tm)) ? o[String(tm)] : null;
      const how = x ? Array.from(String(x[1])).map((c) => STREAM_HOW[c]).filter(Boolean) : [];
      return x && how.length && /^\w+$/.test(String(x[0])) ? [{ name, logo: "", how, url: url(String(x[0])) }] : [];
    });
  }
  function streamUrl(name, tm, title, ids) {
    const id = (k) => {
      const o = ids && ids[k], v = o && Object.prototype.hasOwnProperty.call(o, String(tm)) ? String(o[String(tm)]) : "";
      return /^[\w.-]+$/.test(v) ? v : "";
    };
    const q = encodeURIComponent(baseTitle(stripEventWords(origTitle(title))));
    if (name === "Netflix") return id("n") ? `https://www.netflix.com/title/${id("n")}` : `https://www.netflix.com/search?q=${q}`;
    if (name === "Disney+" && id("d")) return id("d").startsWith("entity-") ? `https://www.disneyplus.com/browse/${id("d")}` : `https://www.disneyplus.com/movies/wd/${id("d")}`;
    if ((name === "Apple TV" || name === "Apple TV+") && id("a")) return `https://tv.apple.com/tw/movie/${id("a")}`;
    if (name === "MUBI" && id("m")) return `https://mubi.com/films/${id("m")}`;
    if (name === "Prime Video") return `https://www.primevideo.com/search?phrase=${q}`;
    return `https://www.themoviedb.org/movie/${tm}/watch?locale=TW`;
  }
  async function filmStreams(title, release, fid = "") {
    const cf = catalogHit(title, release), tt = cf ? cf.id : /^tt\d{6,10}$/.test(fid) ? fid : await filmImdbId(title, release);
    const ask = cf && cf.tmdb ? { tm: cf.tmdb } : /^tt\d{6,10}$/.test(tt) ? { imdb: tt } : null;
    if (!ask) return null;
    const [r, tw, ids] = await Promise.all([
      socialCall("film-streams", ask),
      loadStreamsTw(),
      Promise.race([loadServed("stream-ids", FESTIVAL_URL.replace(/festival\.json$/, "stream-ids.json"), 24 * 400, (x) => !!x.n && !!x.a).catch(() => null), delay(4e3).then(() => null)])
    ]);
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.list)) throw new Error("streams " + r.status);
    const tm = Number(r.data.tm) || 0;
    if (!tm) return null;
    const list = r.data.list.map(([name, logo, ...how]) => ({ name: STREAM_NAME[name] || name, logo, how, url: streamUrl(STREAM_NAME[name] || name, tm, title, ids) }));
    return { tm, list: tw ? [...list, ...streamsLocal(tw, tm)] : list, local: !!tw };
  }
  var WALL_LANGS = [{ id: "zh-TW", label: "中文（臺灣）" }, { id: "zh", label: "中文（其他地區）" }, { id: "none", label: "無文字" }, { id: "en", label: "英文" }, { id: "ja", label: "日文" }, { id: "ko", label: "韓文" }, { id: "other", label: "其他語言" }, { id: "bg", label: "橫式海報" }];
  var wallLang = (x) => x.b ? "bg" : x.l === "zh" ? x.r === "TW" ? "zh-TW" : "zh" : !x.l ? "none" : x.l === "en" || x.l === "ja" || x.l === "ko" ? x.l : "other";
  async function giftWallInfo(imdb, fresh = false) {
    const r = await socialCall("gift-wall", fresh ? { imdb, fresh: true } : { imdb });
    if (r.status === 429) throw new Error("今天查圖的次數到上限了，可以先不配圖");
    if (r.status !== 200 || !r.data) throw new Error("海報暫時讀不到，可以先不配圖");
    return { list: r.data.list || [], tmdb: Number(r.data.tmdb) || 0 };
  }
  var giftWall = async (imdb) => (await giftWallInfo(imdb)).list;
  function tmdbPosterPage(tmdb2, lang) {
    const il = lang === "zh-TW" || lang === "zh" ? "zh" : lang === "none" ? "xx" : /^(en|ja|ko)$/.test(lang) ? lang : "";
    return "https://www.themoviedb.org/movie/" + tmdb2 + "/images/posters?language=zh-TW" + (il ? "&image_language=" + il : "");
  }
  async function findGenreCandidates(q, en = "", year = "") {
    const r = await socialCall("genre-find", { q, en, y: year });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了，請改用自己勾選");
    if (r.status !== 200 || !r.data) throw new Error("暫時查不到，請稍後再試，或改用自己勾選");
    return r.data.list || [];
  }
  function findTries(title) {
    const base = baseTitle(origTitle(title)), head = base.split(/[【〈《\[]|\s[-－–]\s?|[-－–]{1}(?=[^\d])/)[0] || "", tries = [];
    for (const t of [...searchTitles(title), head, head.replace(/劇場版|電影版/g, " ")]) {
      const x = t.replace(/\s+/g, " ").trim();
      if (x.length >= 2 && tries.indexOf(x) < 0) tries.push(x);
    }
    if (!tries.length && base.trim()) tries.push(base.trim());
    return tries.slice(0, 4);
  }
  async function findGenreCandidatesFor(title, en = "", year = "") {
    const tries = findTries(title);
    let first = true;
    for (const q of tries) {
      const list = await findGenreCandidates(q, first ? en : "", year);
      first = false;
      if (list.length) return { list, q };
    }
    return { list: [], q: tries[0] || baseTitle(origTitle(title)) };
  }
  var catalogMem = null;
  function catalogStore() {
    if (catalogMem) return catalogMem;
    let d = null;
    try {
      d = JSON.parse(cacheGet("catalog.json") || "null");
    } catch (_) {
    }
    return catalogMem = { films: d && d.films || {}, miss: d && d.miss || {} };
  }
  function catalogSave() {
    const st = catalogStore();
    const ks = Object.keys(st.films);
    if (ks.length > 600) for (const k of ks.slice(0, ks.length - 600)) delete st.films[k];
    for (const k of Object.keys(st.miss)) if (Date.now() - st.miss[k] > 864e5) delete st.miss[k];
    try {
      cacheSet("catalog.json", JSON.stringify(st));
    } catch (_) {
    }
  }
  function catalogNote(f) {
    const st = catalogStore(), k = communityKey(f.title);
    delete st.films[k];
    st.films[k] = f;
    if (f.p) delete st.miss[k];
    else st.miss[k] = Date.now();
    return f;
  }
  function catalogHit(title, release) {
    const f = catalogStore().films[communityKey(title)];
    if (!f) return null;
    const y = release && /\d{4}/.test(release) ? Number(release.slice(0, 4)) : 0;
    return y && f.y && Math.abs(y - f.y) > 1 ? null : f;
  }
  var catalogBare = (f) => !f.p && (!f.y || f.y >= (/* @__PURE__ */ new Date()).getFullYear() - 1);
  function catalogForget(title) {
    const nk = normTitle(title);
    for (const m of [posterOnly, posterLightMem, posterFinal, posterDone]) for (const key of Object.keys(m)) if (key.indexOf(title) >= 0 || key === nk) delete m[key];
    for (const key of Object.keys(ratingsMem)) if (key.indexOf(nk) === 0) delete ratingsMem[key];
  }
  var catalogKnowFail = 0;
  async function catalogKnow(titles, wait = false) {
    const st = catalogStore();
    const ask = Array.from(new Set(titles.filter((t) => {
      const k = communityKey(t), had = st.films[k];
      return t && !isTv(t) && (!had || !wait && catalogBare(had)) && (wait || !(Date.now() - (st.miss[k] || 0) < 864e5));
    }))).slice(0, 60);
    if (!ask.length || !wait && Date.now() - catalogKnowFail < 6e4) return;
    const r = await Promise.race([socialCall("film-get", { ts: ask }).catch(() => null), delay(wait ? 3e4 : 2500).then(() => null)]);
    if (!r || r.status !== 200 || !r.data) {
      if (wait) throw new Error("片庫暫時查不到");
      catalogKnowFail = Date.now();
      return;
    }
    for (const t of ask) st.miss[communityKey(t)] = Date.now();
    for (const f of r.data.list || []) if (f && f.title && f.tmdb) {
      const old = st.films[communityKey(f.title)];
      catalogNote(f);
      if (old && (old.p !== f.p || old.id !== f.id)) {
        catalogForget(f.title);
        if (old.id !== f.id) filmIxMem = null;
      }
    }
    catalogSave();
  }
  async function catalogFind(q) {
    const r = await socialCall("film-find", { q: q.trim().slice(0, 80) });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了，請明天再試");
    if (r.status !== 200 || !r.data) throw new Error("暫時查不到，請稍後再試");
    return r.data.list || [];
  }
  async function catalogPeek(tmdb2) {
    const r = await socialCall("film-open", { id: tmdb2, peek: true });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了，請明天再試");
    if (r.status === 404) throw new Error("TMDB 上找不到這部片");
    if (r.status !== 200 || !r.data) throw new Error("暫時讀不到這部片，請稍後再試");
    return { id: String(r.data.id || ""), y: Number(r.data.y) || 0, film: r.data.film || null };
  }
  var SRC_ORDER = ["上映中", "即將上映", "歷年", "官網戲院", "片庫"];
  function buildFilmIndex(src) {
    const by = {};
    const add = (label, title, year, fid, p) => {
      if (fid) (by[communityKey(title)] ||= []).push({ src: label, year: year || 0, fid, ...p ? { p } : {} });
    };
    const tt = (id) => /^tt\d+$/.test(id || "") ? id : "";
    for (const r of src.now) add("上映中", r.title, r.year, tt(r.id), r.p);
    for (const r of src.soon) add("即將上映", r.title, r.year, tt(r.id), r.p);
    for (const r of src.years) add("歷年", r.title, r.year, tt(r.id), r.p);
    for (const r of src.official) add("官網戲院", r.title, r.year, tt(r.id));
    for (const r of src.catalog) add("片庫", r.title, r.year, tt(r.id) || (r.tmdb ? "tm" + r.tmdb : ""), r.year);
    return { admin: src.admin, by };
  }
  function filmIdIn(ix, title, release) {
    return filmIdKeyIn(ix, communityKey(filmTitle(title)), typeof release === "number" ? release : release && /\d{4}/.test(release) ? Number(release.slice(0, 4)) : 0);
  }
  function filmIdKeyIn(ix, k, y) {
    if (isMono(k)) return { fid: "k:" + k + (y ? "|" + y : ""), src: "" };
    const list = ix.by[k] || [];
    const subs = Object.keys(ix.admin).filter((a) => a.startsWith(k + "|") && /^(?:19|20)\d\d$/.test(a.slice(k.length + 1)) && /^tt\d+$/.test(ix.admin[a].id)).map((a) => ({ year: Number(a.slice(k.length + 1)), fid: ix.admin[a].id }));
    const sub = y ? subs.filter((r) => Math.abs(r.year - y) <= 1).sort((p, q) => Math.abs(p.year - y) - Math.abs(q.year - y))[0] : null;
    if (sub) return { fid: sub.fid, src: "管理員" };
    const o = ix.admin[k];
    if (o && /^tt\d+$/.test(o.id) && !(o.ry && y && Math.abs(y - o.ry) > 1)) {
      const others = !y && o.ry ? list.filter((r) => r.src !== "片庫" && r.year && Math.abs(r.year - o.ry) > 1 && r.fid !== o.id) : [];
      if (!others.length) return { fid: o.id, src: "管理員" };
      const latest = others.slice().sort((a, b) => b.year - a.year)[0];
      const multi = Array.from(/* @__PURE__ */ new Set([o.id, ...others.map((r) => r.fid)]));
      return latest.year > o.ry ? { fid: latest.fid, src: latest.src, multi } : { fid: o.id, src: "管理員", multi };
    }
    for (const label of SRC_ORDER) {
      const rows = list.filter((r) => r.src === label);
      if (!rows.length) continue;
      if (y) {
        const hit = label === "片庫" ? rows[0] : rows.filter((r) => !r.year || Math.abs(r.year - y) <= 1).sort((a, b) => Math.abs(a.year - y) - Math.abs(b.year - y))[0];
        if (hit) return { fid: hit.fid, src: label };
        continue;
      }
      const ids = Array.from(new Set(rows.map((r) => r.fid)));
      const latest = rows.slice().sort((a, b) => b.year - a.year)[0];
      return ids.length > 1 ? { fid: latest.fid, src: label, multi: ids } : { fid: latest.fid, src: label };
    }
    return { fid: "k:" + k + (y ? "|" + y : ""), src: "" };
  }
  var filmIxMem = null;
  function loadFilmIndex() {
    if (filmIxMem && Date.now() - filmIxMem.at < 3e5) return filmIxMem.job;
    const job = (async () => {
      const [movies, box, yr, meta, up] = await Promise.all([loadMovies().catch(() => []), loadBoxOfficeFull().catch(() => null), loadYearRatings().catch(() => null), loadMeta().catch(() => null), loadUpcoming().catch(() => []), loadOverAll().catch(() => null)]);
      const yearOf = (s) => Number(String(s || "").slice(0, 4)) || 0;
      const now = [], years = [], yearItems = [];
      for (const m of movies) {
        const e = meta && (meta.movies[normTitle(m.title)] || meta.movies[normTitle(baseTitle(m.title))]);
        const id = e && e.im && e.im.id || (String(e && e.r && e.r.imdb && e.r.imdb.url || "").match(/tt\d+/) || [])[0] || "";
        const rel = e && e.rd && e.rd0 && m.release === e.rd0 ? e.rd : m.release || e && e.rd;
        if (id) now.push({ title: m.title, year: yearOf(rel), id, p: e && e.im && e.im.id === id ? Number(e.im.year) || 0 : 0 });
      }
      const ys = box && box.years || {};
      for (const y of Object.keys(ys)) for (const x of ys[y]) {
        yearItems.push(x);
        const rec = yr ? yr.ratings[yearRatingKey(x.name, x.release)] : void 0;
        if (rec && rec.id) years.push({ title: x.name, year: yearOf(x.release), id: rec.id, p: Number(rec.y) || 0 });
      }
      const st = catalogStore();
      const ix = buildFilmIndex({
        admin: identOverNow,
        now,
        years,
        soon: up.filter((f) => f.tt).map((f) => ({ title: f.title, year: yearOf(f.release), id: f.tt, p: Number(f.y) || 0 })),
        official: Object.values(officialIdents).filter((r) => r.t && r.id).map((r) => ({ title: r.t, year: yearOf(r.rel), id: r.id })),
        catalog: Object.values(st.films).map((f) => ({ title: f.title, year: f.y, id: f.id, tmdb: f.tmdb }))
      });
      return { ix, movies, soon: up, years: yearItems };
    })();
    filmIxMem = { at: Date.now(), job };
    job.then((r) => {
      filmIxNow = r.ix;
    }, () => {
      filmIxMem = null;
    });
    return job;
  }
  var filmIxNow = null;
  var filmHints = {};
  function filmHint(title, release) {
    const y = Number(String(release || "").slice(0, 4)) || 0;
    if (y) filmHints[communityKey(title)] = y;
  }
  var aliasNow = {};
  var fwNow = {};
  var dataFid = {};
  function okAlias(a) {
    const out = {};
    if (a && typeof a === "object") {
      for (const [fid, k] of Object.entries(a)) if (/^(tt\d{6,10}|tm\d{1,9})$/.test(fid) && typeof k === "string" && k && k.length <= 120) out[fid] = k;
    }
    return out;
  }
  function dataKeyIn(ix, alias, k, y, fw) {
    if (!k) return k;
    let any = false;
    for (const _ in alias) {
      any = true;
      break;
    }
    const fid = any && ix ? fidPick(ix, k, y) : "";
    return fid && alias[fid] || fw && fw[k] || k;
  }
  function okFw(a) {
    const out = {};
    if (a && typeof a === "object") {
      for (const [k, t] of Object.entries(a)) if (k && k.length <= 120 && typeof t === "string" && t && t.length <= 120 && t !== k) out[k] = t;
    }
    return out;
  }
  var aliasSeeded = false;
  var overLoaded = false;
  function aliasSeed() {
    if (aliasSeeded) return;
    aliasSeeded = true;
    if (!overLoaded) try {
      const d = JSON.parse(cacheGet("genre-over.json") || "null") || {};
      aliasNow = okAlias(d.alias);
      fwNow = okFw(d.fw);
    } catch (_) {
    }
  }
  function favFix(s) {
    aliasSeed();
    const list = s.favMovies || [];
    let hit = false;
    const next = list.map((f) => {
      const k = f.fest ? f.key : f.fid && aliasNow[f.fid] || fwNow[f.key] || f.key;
      if (k === f.key) return f;
      hit = true;
      return { ...f, key: k };
    });
    if (!hit) return;
    s.favMovies = favJoin(next);
  }
  function dataKey(title, release) {
    if (isTv(title)) return title;
    const k = communityKey(filmTitle(title));
    aliasSeed();
    const y = Number(String(release || "").slice(0, 4)) || filmHints[k] || 0;
    const to = dataKeyIn(filmIxNow, aliasNow, k, y, fwNow);
    if (to !== k && filmIxNow) dataFid[to] = fidPick(filmIxNow, k, y);
    return to;
  }
  async function dataReady() {
    await Promise.race([loadOverAll().catch(() => null), delay(1500)]);
    for (const _ in aliasNow) {
      await Promise.race([loadFilmIndex().catch(() => null), delay(4e3)]);
      break;
    }
  }
  var FID_OPS = { vote: true, note: true, "note-add": true, entry: true, "gift-add": true };
  function fidPick(ix, k, y) {
    const r = filmIdKeyIn(ix, k, y);
    return r.multi && !y ? "" : r.fid;
  }
  var fidKnown = (title) => {
    const f = fidNow(communityKey(filmTitle(title)));
    return /^tt\d+$/.test(f) ? f : "";
  };
  var fidNow = (k) => filmIxNow ? fidPick(filmIxNow, k, filmHints[k] || 0) : "";
  async function fidsFor(keys) {
    const out = {};
    for (const k of keys) out[k] = await fidForKey(k).catch(() => "");
    return out;
  }
  async function fidForKey(k) {
    if (isTv(k)) return "";
    if (dataFid[k]) return dataFid[k];
    const got = await Promise.race([loadFilmIndex().then((r) => r.ix), delay(1500).then(() => null)]).catch(() => null);
    const ix = got || filmIxNow;
    return ix ? fidPick(ix, k, filmHints[k] || 0) : "";
  }
  async function filmIdOf(title, release) {
    let r = filmIdIn((await loadFilmIndex()).ix, title, release);
    if (!r.src && !isMono(title) && !catalogHit(title)) {
      await catalogKnow([title]).catch(() => void 0);
      if (catalogHit(title)) {
        filmIxMem = null;
        r = filmIdIn((await loadFilmIndex()).ix, title, release);
      }
    }
    return r;
  }
  async function auditIdents(titles, know = true) {
    if (know) for (let i = 0; i < titles.length; i += 60) {
      const part = titles.slice(i, i + 60);
      await catalogKnow(part, true).catch(() => catalogKnow(part, true)).catch(() => void 0);
    }
    filmIxMem = null;
    const { ix } = await loadFilmIndex();
    const out = {};
    for (const t of titles) {
      const apart = /〔\d{4}〕$/.test(t) && Object.keys(aliasNow).find((f) => aliasNow[f] === t);
      if (apart) {
        out[t] = { id: apart, src: "管理員" };
        continue;
      }
      const r = filmIdIn(ix, t);
      out[t] = { id: r.src ? r.fid : "", src: r.src, multi: r.multi };
      if (r.multi) {
        const years = {}, adm = ix.admin[communityKey(t)];
        for (const x of ix.by[communityKey(t)] || []) if (x.src !== "片庫" && r.multi.indexOf(x.fid) >= 0 && x.year > (years[x.fid] || 0)) years[x.fid] = x.year;
        if (adm && adm.ry && r.multi.indexOf(adm.id) >= 0) years[adm.id] = adm.ry;
        out[t].years = years;
      }
    }
    return out;
  }
  function noteMove(kind, fid, from, to) {
    const prev = genreOverMem ? genreOverMem.job : loadOverAll();
    const job = prev.then((o) => {
      const n = { ...o, alias: { ...o.alias }, fw: { ...o.fw } };
      if (kind === "unsplit") delete n.alias[fid];
      else if (kind === "unmerge") {
        delete n.fw[to];
        if (fid && n.alias[fid] === from) delete n.alias[fid];
      } else if (fid && kind !== "retag") n.alias[fid] = to;
      if (kind === "merge") {
        n.fw[from] = to;
        for (const k of Object.keys(n.fw)) if (n.fw[k] === from) n.fw[k] = to;
      }
      try {
        cacheSet("genre-over.json", JSON.stringify({ at: Date.now(), ...n }));
      } catch (_) {
      }
      aliasNow = n.alias;
      fwNow = n.fw;
      moviesCache = null;
      return n;
    });
    genreOverMem = { at: Date.now(), job };
    for (const k of [from, to]) delete communityMem[k];
  }
  async function auditMoves() {
    const all = await loadOverAll(true);
    return { fw: all.fw, alias: all.alias };
  }
  function splitFids(k, id, alias) {
    const multi = id && id.multi || [];
    if (/〔\d{4}〕$/.test(k) || multi.some((f) => alias[f] !== void 0)) return [];
    return multi.filter((f) => (id && id.years || {})[f]);
  }
  function auditCands(title, list) {
    const k = communityKey(title), same = list.filter((c) => communityKey(c.t) === k || !!c.o && communityKey(c.o) === k);
    if (!(same.length ? same : list).some((c) => c.im)) return null;
    return { cands: [...same, ...list.filter((c) => same.indexOf(c) < 0)], ...same.length === 1 ? { sure: same[0] } : {} };
  }
  async function auditPlan(rows, find) {
    const row = (r) => ({ diary: 0, rated: 0, notes: 0, gifts: 0, favs: 0, fest: 0, ...r });
    const list = rows.filter((r) => !isTv(r.k) && !isTv(r.title)).map(row);
    const moves = await auditMoves();
    const rated = await auditRatedKeys().catch(() => []);
    for (const k of rated) if (!isTv(k) && !list.some((r) => r.k === k || communityKey(r.title) === k)) list.push(row({ k, title: k, pub: 1 }));
    const ids = list.length ? await auditIdents(list.map((r) => r.title)) : {};
    const have = new Set(list.map((r) => communityKey(r.title)).concat(list.map((r) => r.k)));
    const idle = (await loadMovies().catch(() => [])).filter((m) => !m.comingSoon && !have.has(communityKey(m.title)) && !comboIs(m.title) && !isAudio(m.title)).map((m) => row({ k: communityKey(m.title), title: m.title, cc: m.cinemaCount || 0 }));
    if (idle.length) Object.assign(ids, await auditIdents(idle.map((r) => r.title), false).catch(() => ({})));
    const got = (r) => ids[r.title] || { id: "", src: "" };
    const size = (r) => r.diary + r.gifts + r.favs + (r.pub ? 1 : 0);
    const items = [], base = { fid: "", fids: [], multi: [], years: {} };
    const none = list.filter((r) => !got(r).id && !isMono(r.title) && !comboIs(r.title)).sort((a, b) => size(b) - size(a)), wait = [], found = {};
    for (let i = 0; i < none.length; i += 9) await Promise.all([0, 3, 6].map((j) => none.slice(i + j, i + j + 3)).filter((p) => p.length).map(async (p) => {
      Object.assign(found, await find(p.map((r) => ({ k: r.k, t: findTries(r.title) }))).catch(() => ({})));
    }));
    for (const r of none) {
      const l = found[r.k], c = l ? auditCands(r.title, l) : null;
      if (c) items.push({ ...base, code: `none|${r.k}`, kind: "none", title: r.title, row: r, ...c });
      else wait.push({ row: r, ok: !!l });
    }
    const groups = {};
    for (const r of [...list, ...idle]) if (got(r).id) (groups[got(r).id] ||= []).push(r);
    for (const id of Object.keys(groups)) {
      if (new Set(groups[id].map((r) => communityKey(r.title))).size < 2) continue;
      const same = groups[id].filter((r) => !got(r).multi && moves.fw[r.k] === void 0).sort((a, b) => size(b) - size(a) || (b.cc || 0) - (a.cc || 0) || a.title.length - b.title.length);
      for (const r of same.slice(1)) if (r.k !== same[0].k) items.push({ ...base, code: `merge|${r.k}|${same[0].k}`, kind: "merge", title: r.title, row: r, to: same[0], fid: /^(tt\d{6,10}|tm\d{1,9})$/.test(id) ? id : "" });
    }
    for (const r of list) {
      const fids = splitFids(r.k, got(r), moves.alias);
      if (fids.length) items.push({ ...base, code: `split|${r.k}`, kind: "split", title: r.title, row: r, fids, multi: got(r).multi || [], years: got(r).years || {} });
    }
    fixListRelease(await loadMeta().catch(() => null));
    for (const t of comboTodo()) items.push({ ...base, code: `combo|${communityKey(t)}`, kind: "combo", title: t, row: row({ k: communityKey(t), title: t }) });
    const seen = /* @__PURE__ */ new Set();
    return { list, ids, moves, wait, items: items.filter((x) => !seen.has(x.code) && !!seen.add(x.code)) };
  }
  async function auditTodo(list, find, hold = []) {
    const plan = await auditPlan(list, find);
    hold.push(...plan.wait.filter((w) => !w.ok).map((w) => `none|${w.row.k}`));
    return plan.items.flatMap((x) => x.kind === "combo" ? [] : x.kind === "split" ? x.fids.map((f) => `${x.code}|${f}`) : [x.code]);
  }
  async function auditRatedKeys() {
    const r = await platform().fetchText(`${COMMUNITY_SUMMARY_URL}?t=${Math.floor(Date.now() / 6e5)}`, { accept: "application/json" });
    const d = r.status === 200 ? JSON.parse(r.body) : null;
    const m = d && typeof d === "object" ? d.movies && typeof d.movies === "object" ? d.movies : d : {};
    return Object.keys(m).filter((k) => k && k.length <= 120 && typeof m[k] === "object");
  }
  async function twFilmOfImdb(id) {
    if (!/^tt\d+$/.test(id)) return null;
    const { ix, movies, soon, years } = await loadFilmIndex();
    const tw = { admin: ix.admin, by: Object.fromEntries(Object.entries(ix.by).map(([k, v]) => [k, v.filter((r) => r.src !== "片庫")])) };
    const is = (title, release) => {
      if (isAudio(title)) return false;
      const r = filmIdIn(tw, title, release);
      return !!r.src && r.fid === id;
    };
    for (const m of movies) if (is(m.title, m.release)) return { kind: "now", m };
    for (const u of soon) if (is(u.title, u.release)) return { kind: "soon", u };
    let best = null;
    for (const x of years) if (is(x.name, x.release) && (!best || String(x.release || "") > String(best.release || ""))) best = x;
    return best ? { kind: "year", x: best } : null;
  }
  async function audioTwin(title) {
    if (comboIs(title)) return null;
    const a = isAudio(title), k = communityKey(filmTitle(title));
    return (await loadMovies().catch(() => [])).find((m) => isAudio(m.title) !== a && communityKey(filmTitle(m.title)) === k) || null;
  }
  async function twFilmOfTitle(name) {
    const k = communityKey(name);
    if (!k || isTv(name)) return null;
    const { movies, soon, years } = await loadFilmIndex();
    const is = (t) => !isAudio(t) && !isMono(t) && !comboIs(t) && communityKey(t) === k;
    const m = movies.find((x2) => is(x2.title));
    if (m) return { kind: "now", m };
    const u = soon.find((x2) => is(x2.title));
    if (u) return { kind: "soon", u };
    const x = years.filter((v) => is(v.name)).sort((a, b) => String(b.release || "").localeCompare(String(a.release || "")))[0];
    return x ? { kind: "year", x } : null;
  }
  async function monoTwin(title, release) {
    if (comboIs(title)) return null;
    const mono = isMono(title), k = communityKey(origTitle(title)), y = Number(String(release || "").slice(0, 4)) || 0;
    const { movies, soon, years } = await loadFilmIndex();
    const is = (t, r) => {
      const n = Number(String(r || "").slice(0, 4)) || 0;
      return !isAudio(t) && isMono(t) !== mono && communityKey(origTitle(t)) === k && (!y || !n || Math.abs(n - y) <= 2);
    };
    const m = movies.find((x2) => is(x2.title, x2.release));
    if (m) return { kind: "now", m };
    const u = soon.find((x2) => is(x2.title, x2.release));
    if (u) return { kind: "soon", u };
    const x = years.filter((v) => is(v.name, v.release)).sort((a, b) => String(b.release || "").localeCompare(String(a.release || "")))[0];
    return x ? { kind: "year", x } : null;
  }
  var relTag = (tw) => {
    const nx = tw && tw.kind === "now" ? nextShow(tw.m) : "";
    return nx ? { tag: "next", say: nx } : tw && tw.kind === "now" ? { tag: "now", say: "上映中" } : tw && tw.kind === "soon" ? { tag: "soon", say: "即將上映" } : { tag: "", say: "" };
  };
  var relatedMem = {};
  var twInfo = (tw) => tw.kind === "now" ? { title: tw.m.title, release: tw.m.release || "" } : tw.kind === "soon" ? { title: tw.u.title, release: tw.u.release || "" } : { title: tw.x.name, release: String(tw.x.release || "") };
  var relPoster = (title, release, fallback) => Promise.race([posterLight(title, release || void 0).catch(() => ""), delay(2500).then(() => "")]).then((p) => p || fallback);
  function titleStem(title) {
    const full = communityKey(baseTitle(title));
    const cut = baseTitle(title).split(/[：:－—\-·・／/\s]|第[\d一二三四五六七八九十]+|\d/)[0] || "";
    const stem = communityKey(cut);
    if (stem.length >= 2 && stem.length < full.length) return stem;
    return full.length >= 3 ? full : "";
  }
  async function filmRelated(title, release) {
    const r = await filmRelatedList(title, release);
    if (!r) return null;
    const fill = (f) => {
      if (!f.tw) return Promise.resolve(f);
      const i = twInfo(f.tw);
      return relPoster(i.title, i.release, f.c0 || "").then((poster) => ({ ...f, poster }));
    };
    const [series, near] = await Promise.all([Promise.all(r.series.map(fill)), Promise.all(r.near.map(fill))]);
    return { name: r.name, series, near };
  }
  function filmRelatedList(title, release) {
    const key = communityKey(title) + "|" + String(release || "").slice(0, 4);
    return relatedMem[key] ||= (async () => {
      const me = communityKey(title);
      const imdb = await filmImdbId(title, release).catch(() => "");
      let name = "", series = [];
      if (imdb) {
        const r = await socialCall("film-related", { imdb }).catch(() => null);
        const s = r && r.status === 200 && r.data && r.data.series ? r.data.series : null;
        if (s && s.parts && s.parts.length > 1) {
          name = s.name || "";
          series = await Promise.all(s.parts.map(async (p) => {
            const tw = p.imdb ? await twFilmOfImdb(p.imdb).catch(() => null) : null;
            const info = tw ? twInfo(tw) : null, tm = giftImg(p.p, "w185");
            const cur = !!p.imdb && p.imdb === imdb || !!info && communityKey(info.title) === me;
            return { title: info ? info.title : p.t || p.o, y: p.y || (info ? Number(info.release.slice(0, 4)) || 0 : 0), poster: info ? "" : tm, c0: tm, ...relTag(tw), cur, tw, c: tw ? null : { id: p.id, t: p.t, o: p.o, y: p.y, p: p.p } };
          }));
        }
      }
      const stem = titleStem(title), near = [];
      if (stem) {
        const { movies, soon, years } = await loadFilmIndex();
        const seen = { [me]: true };
        for (const f of series) seen[communityKey(f.title)] = true;
        const add = (tw) => {
          const i = twInfo(tw), k = communityKey(i.title);
          if (seen[k] || !k.startsWith(stem)) return;
          seen[k] = true;
          near.push({ title: i.title, y: Number(i.release.slice(0, 4)) || 0, poster: "", ...relTag(tw), cur: false, tw, c: null });
        };
        for (const m of movies) add({ kind: "now", m });
        for (const u of soon) add({ kind: "soon", u });
        for (const x of years.slice().sort((a, b) => String(b.release || "").localeCompare(String(a.release || "")))) add({ kind: "year", x });
        near.sort((a, b) => b.y - a.y);
        near.length = Math.min(near.length, 6);
      }
      return series.length || near.length ? { name, series, near } : null;
    })();
  }
  var ROLE_NAMES = [[2, "導演"], [1, "演員"], [4, "監製"], [8, "編劇"]];
  var roleText = (bits) => ROLE_NAMES.filter(([b]) => bits & b).map(([, n]) => n).join("、");
  var peopleKey = (t) => searchKey(t).replace(/[·・‧•．.\-－—'’\s]/g, "");
  var peopleMain = null;
  var peopleMore = null;
  var peopleMoreDone = false;
  var peopleTried = false;
  function loadPeopleFile(file, films) {
    return (async () => {
      const r = await platform().fetchText(`https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/data/${file}?t=${Math.floor(Date.now() / 216e5)}`, { accept: "application/json" });
      const d = r.status === 200 ? JSON.parse(r.body) : null;
      if (!d || !Array.isArray(d.p)) return null;
      const byId = /* @__PURE__ */ new Map();
      for (const row of d.p) byId.set(row[0], row);
      return { f: Array.isArray(d.f) ? d.f : films || [], p: d.p, keys: null, byId };
    })().catch(() => null);
  }
  var peopleFirst = () => peopleMain ||= loadPeopleFile("people.json").then((ix) => {
    if (!ix) peopleMain = null;
    return ix;
  });
  function peopleRest() {
    return peopleMore ||= peopleFirst().then((a) => a ? loadPeopleFile("people-more.json", a.f) : null).then((ix) => {
      peopleTried = true;
      if (ix) peopleMoreDone = true;
      else peopleMore = null;
      return ix;
    });
  }
  var peopleAllLoaded = () => peopleMoreDone;
  var peopleSearched = () => peopleMoreDone || peopleTried;
  var personNameKey = (t) => peopleKey(t);
  var rowHit = (row) => {
    let roles = 0;
    for (let i = 4; i < row.length; i++) roles |= row[i] & 15;
    return { id: row[0], name: row[1], orig: row[2] || "", img: row[3] || "", n: row.length - 4, roles };
  };
  async function searchPeople(query, max = 3) {
    const q = peopleKey(query);
    if (q.length < (/[^\x00-\x7f]/.test(q) ? 2 : 3)) return [];
    const a = await peopleFirst();
    if (!a) return [];
    const b = peopleMoreDone && peopleMore ? await peopleMore : null;
    const out = [];
    for (const ix of [a, b]) {
      if (!ix) continue;
      const keys = ix.keys ||= ix.p.map((row) => peopleKey(row[1]) + "\n" + (row[2] ? peopleKey(row[2]) : ""));
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i], at = k.indexOf(q);
        if (at < 0) continue;
        const [zh, orig] = k.split("\n");
        out.push({ rank: zh === q || orig === q ? 0 : zh.startsWith(q) || orig.startsWith(q) ? 1 : 2, row: ix.p[i] });
      }
    }
    out.sort((x, y) => x.rank - y.rank || y.row.length - x.row.length);
    const maps = await Promise.race([personFilmMaps().catch(() => null), delay(4e3).then(() => null)]);
    return out.slice(0, max).map((x) => {
      const hit = rowHit(x.row);
      if (maps) {
        const seen = /* @__PURE__ */ new Set();
        for (let i = 4; i < x.row.length; i++) {
          const code = a.f[Math.floor(x.row[i] / 16)];
          if (maps.byCode.has(code)) seen.add(maps.tmOf.get(code) || code);
        }
        hit.n = seen.size;
      }
      return hit;
    });
  }
  var personMem = {};
  async function personFilmMaps() {
    const [{ movies, soon, years }, yr, meta] = await Promise.all([loadFilmIndex(), loadYearRatings().catch(() => null), loadMeta().catch(() => null)]);
    const byCode = /* @__PURE__ */ new Map(), byTm = /* @__PURE__ */ new Map(), tmOf = /* @__PURE__ */ new Map();
    for (const x of years.slice().sort((a, b) => String(a.release || "").localeCompare(String(b.release || "")))) {
      const code = yearRatingKey(x.name, x.release), tw = { kind: "year", x };
      byCode.set(code, tw);
      const tm = yr && yr.ratings[code] ? Number(yr.ratings[code].tm) || 0 : 0;
      if (tm && !isMono(x.name)) {
        byTm.set(tm, tw);
        tmOf.set(code, tm);
      }
    }
    for (const u of soon) {
      const tw = { kind: "soon", u }, code = `s|${u.title}|${u.release}`;
      byCode.set(code, tw);
      if (u.tm && !isMono(u.title)) {
        byTm.set(u.tm, tw);
        tmOf.set(code, u.tm);
      }
    }
    for (const m of movies) {
      if (isAudio(m.title)) continue;
      const tw = { kind: "now", m }, k = normTitle(m.title), k2 = normTitle(baseTitle(m.title));
      byCode.set("n|" + k, tw);
      if (k2 !== k && !byCode.has("n|" + k2)) byCode.set("n|" + k2, tw);
      const e = meta && (meta.movies[k] || meta.movies[k2]);
      const tm = e && e.pe && !isMono(m.title) ? Number(e.pe.tm) || 0 : 0;
      if (tm) {
        byTm.set(tm, tw);
        tmOf.set("n|" + k, tm);
        tmOf.set("n|" + k2, tm);
      }
    }
    const live = /* @__PURE__ */ new Map();
    for (const tw of [...soon.map((u) => ({ kind: "soon", u })), ...movies.map((m) => ({ kind: "now", m }))]) {
      const k = communityKey(twInfo(tw).title);
      live.set(k, [...live.get(k) || [], tw]);
    }
    const thisYear = Number(todayTPE().slice(0, 4));
    for (const x of years) {
      const y = Number(String(x.release || "").slice(0, 4)) || 0;
      const hit = y ? (live.get(communityKey(x.name)) || []).filter((tw) => Math.abs((Number(twInfo(tw).release.slice(0, 4)) || thisYear) - y) <= 1).pop() : void 0;
      if (!hit) continue;
      const code = yearRatingKey(x.name, x.release), tm = tmOf.get(code) || 0;
      byCode.set(code, hit);
      if (tm && byTm.get(tm) && byTm.get(tm).kind === "year") byTm.set(tm, hit);
    }
    return { byCode, byTm, tmOf };
  }
  function pullRoot() {
    pullRefresh();
    metaMem = null;
    twIndexMem = null;
    dataListMem = null;
    boxMem = boxYearsMem = boxWeeksMem = null;
    yearRatingsMem = null;
    summaryMem = null;
    noticeMem = null;
  }
  function pullRefresh() {
    expireShowtimes(0);
    forceServed();
    forceUpcoming();
    for (const k of Object.keys(personMem)) delete personMem[Number(k)];
  }
  function personPage(id, hint) {
    const mem = personMem[id];
    if (mem && Date.now() - mem.at < 6e5) return mem.job;
    const job = (async () => {
      const [maps, a, , srv] = await Promise.all([
        personFilmMaps(),
        peopleFirst(),
        peopleRest().catch(() => null),
        socialCall("person", { id }).then((r) => r.status === 200 && r.data && r.data.person ? r.data.person : null, () => null)
      ]);
      const b = peopleMoreDone && peopleMore ? await peopleMore : null;
      const row = a && a.byId.get(id) || b && b.byId.get(id) || null;
      if (!row && !srv) return null;
      const got = /* @__PURE__ */ new Map();
      const put = (tw, tm, roles, c0, y0) => {
        const best = tm && maps.byTm.get(tm) || tw, i = twInfo(best);
        const k = tm ? "tm" + tm : communityKey(i.title) + "|" + i.release.slice(0, 4), old = got.get(k);
        const rk = (t) => t.kind === "now" ? 0 : t.kind === "soon" ? 1 : 2;
        if (old && rk(best) < rk(old.tw)) {
          old.tw = best;
          old.title = i.title;
        }
        if (old) {
          old.roles |= roles;
          if (!old.poster) old.poster = c0;
          if (y0) old.y = y0;
          return;
        }
        got.set(k, { title: i.title, y: y0 || Number(i.release.slice(0, 4)) || 0, roles, tw: best, c: null, poster: c0 });
      };
      if (row && a) for (let i = 4; i < row.length; i++) {
        const v = row[i], code = a.f[Math.floor(v / 16)], tw = maps.byCode.get(code);
        if (tw) put(tw, maps.tmOf.get(code) || 0, v & 15, "", 0);
      }
      const more = [];
      for (const f of srv && srv.films || []) {
        const tw = maps.byTm.get(f.id), img = giftImg(f.p, "w185");
        if (tw) put(tw, f.id, f.r, img, f.y);
        else more.push({ title: f.t || f.o || "", y: f.y, roles: f.r, tw: null, c: { id: f.id, t: f.t, o: f.o || "", y: f.y, p: f.p }, poster: img });
      }
      const rank = (f) => f.tw.kind === "now" ? 0 : f.tw.kind === "soon" ? 1 : 2;
      const twOnce = [...got.values()].sort((x, y) => rank(x) - rank(y) || y.y - x.y || String(twInfo(y.tw).release).localeCompare(String(twInfo(x.tw).release)));
      const have = {};
      for (const f of twOnce) (have[communityKey(f.title)] ||= []).push(f.y);
      const rest = more.filter((f) => f.title && !(have[communityKey(f.title)] || []).some((y) => !y || !f.y || Math.abs(y - f.y) <= 1));
      if (srv) faceNote([[id, srv.p || ""]]);
      const imgPath = srv && srv.p || hint && hint.img || row && row[3] || "";
      return { id, name: row && row[1] || srv && srv.name || hint && hint.name || "", orig: row && row[2] || hint && hint.orig || "", img: personImg(imgPath), imgPath, tw: twOnce, more: rest, bio: srv && srv.b || "", bioLang: srv && srv.bl || "", born: srv && srv.bd || "", died: srv && srv.dd || "", place: srv && srv.pl || "", partial: !srv };
    })();
    personMem[id] = { at: Date.now(), job };
    job.then((v) => {
      if (!v || v.partial) delete personMem[id];
    }, () => {
      delete personMem[id];
    });
    return job;
  }
  var FACE_FILE = "fav-face-at.json";
  var faceMem = null;
  function faceAll() {
    if (faceMem) return faceMem;
    faceMem = {};
    try {
      for (const [k, v] of Object.entries(JSON.parse(cacheGet(FACE_FILE) || "{}") || {})) if (Array.isArray(v) && Date.now() - Number(v[0]) < 30 * 864e5) faceMem[k] = [Number(v[0]), String(v[1] || "")];
    } catch (_) {
    }
    return faceMem;
  }
  function faceNote(got) {
    if (!got.length) return;
    const all = faceAll();
    for (const [id, p] of got) all[id] = [Date.now(), p];
    cacheSet(FACE_FILE, JSON.stringify(all));
  }
  var faceOf = (id, img) => (faceAll()[id] || [0, ""])[1] || img;
  async function faceAsk(ids) {
    const due = ids.filter((id) => !(Date.now() - (faceAll()[id] || [0])[0] < 7 * 864e5)).slice(0, 12);
    for (let i = 0, ok = true; ok && i < due.length; i += 3) {
      const got = [];
      await Promise.all(due.slice(i, i + 3).map(async (id) => {
        const r = await socialCall("person", { id }).catch(() => null);
        if (!r || r.status !== 200 || !r.data) ok = false;
        else got.push([id, String(r.data.person && r.data.person.p || "")]);
      }));
      faceNote(got);
    }
  }
  async function peopleNowSoon(ids) {
    const out = {};
    const [a, , maps] = await Promise.all([peopleFirst(), peopleRest().catch(() => null), personFilmMaps().catch(() => null)]);
    const b = peopleMoreDone && peopleMore ? await peopleMore : null;
    if (!a || !maps) return out;
    for (const id of ids) {
      const row = a.byId.get(id) || b && b.byId.get(id) || null, now = [], next = [], soon = [];
      if (row) for (let i = 4; i < row.length; i++) {
        const code = a.f[Math.floor(row[i] / 16)], tw = maps.byCode.get(code);
        if (!tw || tw.kind === "year") continue;
        const nx = tw.kind === "now" ? nextShow(tw.m).split(" ")[0] : "", t = twInfo(tw).title + (nx ? `（${nx}）` : ""), list = nx ? next : tw.kind === "now" ? now : soon;
        if (list.indexOf(t) < 0) list.push(t);
      }
      out[id] = { now, next, soon: soon.filter((t) => now.indexOf(t) < 0) };
    }
    return out;
  }
  var personPoster = (f) => {
    if (!f.tw) return Promise.resolve(f.poster);
    const i = twInfo(f.tw);
    return relPoster(i.title, i.release, f.poster);
  };
  async function personFind(q) {
    const r = await socialCall("person-find", { q: q.trim() });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了，請明天再試");
    if (r.status !== 200 || !r.data || !Array.isArray(r.data.list)) throw new Error("暫時查不到，請稍後再試");
    return r.data.list.map((x) => ({ id: x.id, name: x.name, orig: x.o || "", img: x.p || "", n: 0, roles: x.k === "Acting" ? 1 : x.k === "Directing" ? 2 : x.k === "Production" ? 4 : x.k === "Writing" ? 8 : 0 }));
  }
  var FACE = "w235_and_h235_face";
  var personImg = (path) => path ? giftImg(path, FACE) : "";
  var faceWhole = (url) => url.replace(FACE, "w185");
  var FACE_ERR = `this.src.indexOf('${FACE}')>0?this.src=this.src.replace('${FACE}','w185'):this.style.display='none'`;
  function festCreditLines(text) {
    const out = [];
    const CJK = "\\u3400-\\u9fff", SEP = "・．·‧•";
    for (const line of String(text || "").split("\n")) {
      const m = line.match(/^\s*([^：:]{1,8})[：:]\s*(.+)$/);
      if (!m) {
        if (line.trim()) return [];
        continue;
      }
      const people = [];
      for (const raw of m[2].split(new RegExp(`、|(?<=[${CJK}])\\s*[,，]\\s*(?=[${CJK}])|[,，](?=\\S)`))) {
        const t = raw.replace(/\s+/g, " ").trim();
        if (!t) continue;
        const pairs = t.match(new RegExp(`[${CJK}][${CJK}${SEP}]*\\s+[A-Za-z\\u00c0-\\u024f][A-Za-z\\u00c0-\\u024f .'’-]*?(?=\\s+[${CJK}]|$)`, "g"));
        const parts = pairs && pairs.length > 1 && pairs.join(" ").length >= t.length - pairs.length ? pairs.map((x) => x.trim()) : [t];
        for (const name of parts) {
          const bare = name.replace(/\s*[（(][^）)]*[）)]\s*/g, " ").trim();
          const two = bare.match(new RegExp(`^([${CJK}][${CJK}${SEP}]*)\\s+([A-Za-z\\u00c0-\\u024f][A-Za-z\\u00c0-\\u024f .'’-]*)$`));
          const ask = (two ? [two[1], two[2].trim()] : [bare]).filter((x) => x.length >= 2);
          if (ask.length) people.push({ name, id: 0, ask });
          else people.push({ name, id: 0, ask: [] });
        }
      }
      if (people.length) out.push({ label: m[1].trim(), people });
    }
    return out;
  }
  function creditLines(cr) {
    if (!cr) return [];
    const row = (label, names, ids) => ({ label, people: String(names || "").split("、").map((n) => n.trim()).filter(Boolean).map((name, i2) => ({ name, id: ids && Number(ids[i2]) || 0 })) });
    const i = Array.isArray(cr.i) ? cr.i : [];
    return [row("導演", cr.d, i[0]), row("演員", cr.c, i[1]), row("監製", cr.pr, i[2]), row("編劇", cr.w, i[3])].filter((r) => r.people.length);
  }
  async function catalogOpen(tmdb2, dis = false) {
    const r = await socialCall("film-open", { id: tmdb2, dis });
    if (r.status === 429) throw new Error("今天查詢的次數到上限了，請明天再試");
    if (r.status === 404) throw new Error("TMDB 上找不到這部片");
    if (r.status !== 200 || !r.data || !r.data.film) throw new Error("暫時讀不到這部片，請稍後再試");
    const f = catalogNote(r.data.film);
    catalogSave();
    catalogForget(f.title);
    return f;
  }
  var comboNow = {};
  var okCombos = (d) => {
    const out = {};
    if (d && typeof d === "object") {
      for (const [k, v] of Object.entries(d)) if (Array.isArray(v) && v.length >= 2 && v.every((x) => x && /^tt\d+$/.test(String(x.id || "")))) out[k] = v;
    }
    return out;
  };
  var comboLike = (title) => /連映|馬拉松場/.test(String(title || "")) || (String(title || "").match(/《[^》]+》/g) || []).length >= 2;
  var comboIs = (title) => comboLike(title) || !!comboNow[communityKey(title)];
  function comboOf(title) {
    const e = metaLast && (metaLast.movies[normTitle(title)] || metaLast.movies[normTitle(baseTitle(title))]);
    const auto = e && Array.isArray(e.cb) && e.cb.length >= 2 ? e.cb : null;
    const adm = comboNow[communityKey(title)];
    if (!adm) return auto;
    return adm.map((x) => {
      const m = auto ? auto.find((y) => y.id === x.id) : null;
      return m ? { ...m, ...x, rt: m.rt, s: m.s } : x;
    });
  }
  var comboTodo = () => (metaLast && metaLast.cbTodo || []).filter((t) => !comboNow[communityKey(t)]);
  var comboTitle = (parts) => parts.length > 3 ? `${parts.slice(0, 2).map((x) => x.t || x.name).join("＋")} 等 ${parts.length} 部` : parts.map((x) => x.t || x.name).join("＋");
  function comboRow(title) {
    if (!title || !comboIs(title)) return null;
    const cb = comboOf(title);
    if (!cb) return { t: title, deck: [] };
    return { t: comboTitle(cb), deck: cb.filter((x) => x.p).map((x) => "https://image.tmdb.org/t/p/w154" + x.p) };
  }
  function noteCombo(title, cb) {
    const k = communityKey(title);
    const prev = genreOverMem ? genreOverMem.job : loadOverAll();
    const job = prev.then((o) => {
      const n = { ...o, cb: { ...o.cb } };
      if (cb) n.cb[k] = cb;
      else delete n.cb[k];
      try {
        cacheSet("genre-over.json", JSON.stringify({ at: Date.now(), ...n }));
      } catch (_) {
      }
      comboNow = n.cb;
      return n;
    });
    genreOverMem = { at: Date.now(), job };
  }
  var combosAdmin = () => loadOverAll().then((a) => a.cb);
  var genreOverMem = null;
  var identOverNow = {};
  var posterOverNow = {};
  function loadOverAll(fresh = false) {
    if (!fresh && genreOverMem && Date.now() - genreOverMem.at < 3e5) return genreOverMem.job;
    const job = (async () => {
      let disk = null;
      try {
        disk = JSON.parse(cacheGet("genre-over.json") || "null");
      } catch (_) {
      }
      const shape = (d) => ({ over: d && d.over || {}, posters: d && d.posters || {}, idents: d && d.idents || {}, alias: okAlias(d && d.alias), fw: okFw(d && d.fw), cb: okCombos(d && d.cb), ev: okShowEv(d && d.ev) });
      if (!fresh && disk && Date.now() - disk.at < 36e5) return shape(disk);
      try {
        const r = await unlessDown(platform().fetchText(`${COMMUNITY_API}/v2/genre-over${fresh ? `?t=${Date.now()}` : ""}`, { accept: "application/json" }), disk);
        if (r.status === 200) {
          const all = shape(JSON.parse(r.body));
          cacheSet("genre-over.json", JSON.stringify({ at: Date.now(), ...all }));
          return all;
        }
      } catch (_) {
      }
      if (fresh) throw new Error("合併、分開的紀錄暫時讀不到");
      return shape(disk);
    })().then((all) => {
      posterOverNow = all.posters;
      identOverNow = all.idents;
      overNow = all.over;
      aliasNow = all.alias;
      fwNow = all.fw;
      comboNow = all.cb;
      showSeed(all.ev);
      overLoaded = true;
      fixListRuntime();
      return all;
    });
    if (fresh) job.then(() => {
      genreOverMem = { at: Date.now(), job };
    }, () => void 0);
    else genreOverMem = { at: Date.now(), job };
    return job;
  }
  function loadGenreOver() {
    return loadOverAll().then((a) => a.over);
  }
  var TMDB_PATH = /^\/[\w.-]+$/;
  var overNow = {};
  var overSubMemo = null;
  function overSubs(k) {
    if (!overSubMemo || overSubMemo.of[0] !== identOverNow || overSubMemo.of[1] !== posterOverNow || overSubMemo.of[2] !== overNow) {
      const by = {};
      for (const m of [identOverNow, posterOverNow, overNow]) for (const key of Object.keys(m)) {
        const hit = key.match(/^(.+)\|((?:19|20)\d\d)$/);
        if (hit && (by[hit[1]] || (by[hit[1]] = [])).indexOf(Number(hit[2])) < 0) by[hit[1]].push(Number(hit[2]));
      }
      overSubMemo = { of: [identOverNow, posterOverNow, overNow], by };
    }
    return overSubMemo.by[k] || [];
  }
  var overYear = (release) => release && /\d{4}/.test(release) ? Number(release.slice(0, 4)) : 0;
  var overSubNear = (k, y) => {
    const near = y ? overSubs(k).filter((s) => Math.abs(s - y) <= 1).sort((p, q) => Math.abs(p - y) - Math.abs(q - y))[0] : 0;
    return near ? `${k}|${near}` : "";
  };
  function identOverOf(title, release) {
    return identOverNow[overKeyOf(title, release)] || null;
  }
  function runtimeOver(title, release) {
    const io = identOverNow[overKeyOf(title, release)];
    if (!io) return null;
    const rt = Number(io.rt) || 0, rt2 = Number(io.rt2) || 0, note = String(io.rn || "");
    if (rt) return { rt, rt2: rt2 > rt ? rt2 : 0, note };
    if (io.nt !== 1 && io.tr !== 1) return null;
    const e = metaLast && (metaLast.movies[normTitle(title)] || metaLast.movies[normTitle(baseTitle(title))]);
    const got = e && e.irq === io.id && Number(e.irt) > 0 ? Number(e.irt) : 0;
    if (!got && io.tr === 1) return null;
    return { rt: got, rt2: 0, note };
  }
  function ratingShort(rating) {
    const r = String(rating || "").trim();
    if (!r) return "";
    if (/限/.test(r)) return "限";
    if (/15|十五/.test(r)) return "輔15";
    if (/12|十二|輔/.test(r)) return "輔12";
    if (/護/.test(r)) return "護";
    if (/普/.test(r)) return "普";
    return r;
  }
  function runtimeLabel(title, release, mins) {
    const ro = runtimeOver(title, release);
    if (ro) return ro.rt ? `${ro.rt}${ro.rt2 ? "–" + ro.rt2 : ""} 分鐘` : "";
    return mins ? `${mins} 分鐘` : "";
  }
  function fixListRuntime() {
    for (const x of moviesCache || []) {
      const ro = runtimeOver(x.title, x.release);
      if (ro) x.runtime = ro.rt;
    }
  }
  function overKeyOf(title, release) {
    title = filmTitle(title);
    const k = communityKey(title), o = identOverNow[k];
    let y = overYear(release);
    if (!y && (o && o.ry || overSubs(k).length)) y = Number((releaseOf(title) || "").slice(0, 4)) || 0;
    return overSubNear(k, y) || (o && o.ry && y && Math.abs(y - o.ry) > 1 ? "" : k);
  }
  function overWriteKey(title, release) {
    title = filmTitle(title);
    const k = communityKey(title), o = identOverNow[k], y = overYear(release);
    if (!y) return k;
    return overSubNear(k, y) || (o && o.ry && Math.abs(y - o.ry) > 1 ? `${k}|${y}` : k);
  }
  function overApplies(title, release) {
    return overKeyOf(title, release) === communityKey(filmTitle(title));
  }
  async function posterOver(title, release) {
    title = filmTitle(title);
    const k = communityKey(title);
    const all = await Promise.race([loadOverAll().catch(() => null), delay(1200).then(() => null)]);
    const ok = overKeyOf(title, release);
    if (!ok) return "";
    const p = (all ? all.posters : posterOverNow)[ok];
    if (!p) {
      const cf = catalogHit(title, release);
      if (cf && TMDB_PATH.test(cf.p)) return "https://image.tmdb.org/t/p/w342" + cf.p;
    }
    return p === "-" ? "-" : p && TMDB_PATH.test(p) ? "https://image.tmdb.org/t/p/w342" + p : "";
  }
  async function identOver(title, release) {
    const k = communityKey(title);
    const all = await Promise.race([loadOverAll().catch(() => null), delay(1200).then(() => null)]);
    const ok = overKeyOf(title, release);
    if (!ok) return null;
    const o = (all ? all.idents : identOverNow)[ok];
    if (o && /^tt\d+$/.test(o.id)) return o;
    const cf = catalogHit(title, release);
    return cf && /^tt\d+$/.test(cf.id) ? { id: cf.id, name: cf.o || cf.title, year: cf.y } : null;
  }
  function noteGenreOver(title, codes, poster, ident, release) {
    const k = overWriteKey(title, release);
    const prev = genreOverMem ? genreOverMem.job : Promise.resolve({ over: {}, posters: {}, idents: {}, alias: {}, fw: {} });
    const job = prev.then((o) => {
      const n = { over: { ...o.over }, posters: { ...o.posters }, idents: { ...o.idents }, alias: o.alias, fw: o.fw, cb: o.cb, ev: o.ev };
      if (ident !== void 0) {
        if (ident) n.idents[k] = ident;
        else delete n.idents[k];
      }
      if (codes) {
        if (codes.length) n.over[k] = codes;
        else delete n.over[k];
      }
      if (poster !== void 0) {
        if (poster) n.posters[k] = poster;
        else delete n.posters[k];
      }
      try {
        cacheSet("genre-over.json", JSON.stringify({ at: Date.now(), ...n }));
      } catch (_) {
      }
      posterOverNow = n.posters;
      identOverNow = n.idents;
      overNow = n.over;
      return n;
    });
    genreOverMem = { at: Date.now(), job };
    if (poster !== void 0) {
      posterOverNow = { ...posterOverNow };
      if (poster) posterOverNow[k] = poster;
      else delete posterOverNow[k];
      for (const m of [posterOnly, posterLightMem, posterFinal, posterDone]) for (const key of Object.keys(m)) delete m[key];
    }
    if (ident !== void 0) {
      identOverNow = { ...identOverNow };
      if (ident) identOverNow[k] = ident;
      else delete identOverNow[k];
      for (const key of Object.keys(ratingsMem)) delete ratingsMem[key];
      for (const m of [posterOnly, posterLightMem, posterFinal, posterDone]) for (const key of Object.keys(m)) delete m[key];
    }
    delete communityMem[k];
  }
  async function reportGenres(title, codes, src = "", pick, more) {
    const k = communityKey(title);
    const r = await sendText(`${COMMUNITY_API}/v2/genre-report`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ m: k, d: deviceId(), g: codes, src, title: baseTitle(title).slice(0, 80), tid: pick ? pick.id : 0, tp: pick ? pick.p : "", ...more || {} }) });
    if (r.status === 429) throw new Error("操作太頻繁，請稍後再試");
    if (r.status !== 200) throw new Error("回報沒有送出，請稍後再試");
    return JSON.parse(r.body).mine || [];
  }
  async function communityVote(title, score) {
    await dataReady();
    const k = dataKey(title);
    const anonFid = signedIn() ? "" : await fidForKey(k).catch(() => "");
    const r = signedIn() ? await socialCall("vote", { m: k, title: baseTitle(title), s: score }).then((x) => ({ status: x.status, body: JSON.stringify(x.data) })) : await sendText(
      `${COMMUNITY_API}/v2/vote`,
      { accept: "application/json", "content-type": "application/json" },
      { method: "POST", body: JSON.stringify({ m: k, d: deviceId(), s: score, .../^(tt|tm)\d+$/.test(anonFid) ? { fid: anonFid } : {} }) }
      // 沒登入的評分也帶電影編號（認得出來才帶）
    );
    if (r.status === 429) throw new Error("投票太頻繁，請稍後再試");
    if (r.status !== 200) throw new Error("評分沒有送出，請稍後再試");
    const c = JSON.parse(r.body);
    communityMem[k] = { ...c, at: Date.now() };
    if (!score) delete notesMem[k];
    saveMyVote(k, c, true, baseTitle(title));
    if (score > 0 && entryHook) {
      try {
        entryHook(k, baseTitle(title));
      } catch (_) {
      }
    }
    return c;
  }
  async function communityTags(title, tags) {
    await dataReady();
    const k = dataKey(title);
    const r = signedIn() ? await socialCall("tags", { m: k, t: tags.slice(0, REVIEW_TAGS_MAX) }).then((x) => ({ status: x.status, body: JSON.stringify(x.data) })) : await sendText(
      `${COMMUNITY_API}/v2/tags`,
      { accept: "application/json", "content-type": "application/json" },
      { method: "POST", body: JSON.stringify({ m: k, d: deviceId(), t: tags.slice(0, REVIEW_TAGS_MAX) }) }
    );
    if (r.status === 429) throw new Error("操作太頻繁，請稍後再試");
    if (r.status === 409) throw new Error("要先評分才能選「看完的感覺」");
    if (r.status !== 200) throw new Error("「看完的感覺」沒有送出，請稍後再試");
    const c = JSON.parse(r.body);
    communityMem[k] = { ...c, at: Date.now() };
    saveMyVote(k, c, true);
    return c;
  }
  var noteMax = () => signedIn() ? 280 : NOTE_MAX;
  var NOTE_LINES = 6;
  var notePlain = (x) => String(x == null ? "" : x).replace(/>!.+?!</g, "（防雷）").replace(/\*\*(.+?)\*\*/g, "$1").replace(/~~(.+?)~~/g, "$1").replace(/\*(.+?)\*/g, "$1").replace(/^[ \t]*(?:>|-)[ \t]?/gm, "").replace(/\s*\n\s*/g, " ").trim();
  var noteTidy = (x) => {
    const lines = String(x || "").replace(/\r\n?/g, "\n").split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
    return lines.length > NOTE_LINES ? lines.slice(0, NOTE_LINES - 1).concat(lines.slice(NOTE_LINES - 1).join(" ")).join("\n") : lines.join("\n");
  };
  var notesViaSite = false;
  function setNotesViaSite(on) {
    notesViaSite = on;
  }
  var NOTE_FOLD_AT = -5;
  var noteHot = (n) => {
    const p = n.p || 0;
    return Math.sign(p) * Math.log10(Math.max(Math.abs(p), 1)) + n.at / 1e3 / 45e3;
  };
  var NOTE_MAX = 60;
  var NOTE_PLACEHOLDER = "不提劇情，說說看完的感覺";
  var NOTE_RULES = "請不要劇透、人身攻擊或貼廣告、連結。被多人檢舉的貼文會自動摺疊或隱藏。";
  var REPORT_REASONS = [
    { id: "spoiler", label: "有劇透", note: "講到結局、反轉、誰死了這類看了會破哏的內容" },
    { id: "abuse", label: "不當內容", note: "人身攻擊、歧視、色情或其他讓人不舒服的內容" },
    { id: "spam", label: "廣告或無關內容", note: "廣告、洗版，或跟這部片無關" }
  ];
  var SPOILER_RE = /結局|兇手|凶手|真相|死了|死掉|沒死|復活|反轉|爆雷|劇透|幕後黑手|最後.{0,8}(死|活|在一起|分手|贏|輸|是|變成|發現)|原來.{0,8}(是|就是)|其實.{0,8}(是|就是)|彩蛋.{0,6}(是|出現|登場)/;
  var noteHasContact = (text) => /https?:|www\.|[a-z0-9-]+\.(com|net|org|tw|cc|io|me|ly|gg|xyz|shop|top)\b|\d{8,}|(?:line|ig|telegram|tg|賴)\s*(?:id)?\s*[:：@]/i.test(String(text || "").normalize("NFC").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, " "));
  var noteLooksSpoiler = (text) => SPOILER_RE.test(String(text || ""));
  function noteDate(at) {
    const day = (t) => new Date(t + 8 * 36e5).toISOString().slice(0, 10);
    const d = day(at), today = todayTPE();
    const diff = Math.round((Date.parse(today) - Date.parse(d)) / 864e5);
    if (diff <= 0) return "今天";
    if (diff === 1) return "昨天";
    if (diff < 7) return `${diff} 天前`;
    return d.slice(0, 4) === today.slice(0, 4) ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : d.replace(/-/g, "/");
  }
  var notesMem = {};
  function keepNotes(k, data) {
    notesMem[k] = { at: Date.now(), data };
    const n = data.notes.filter((x) => !x.hidden && !x.del).length;
    if (communityMem[k]) communityMem[k] = { ...communityMem[k], notes: n };
    const all = readMyVotes();
    if (all[k]) {
      all[k].nn = n;
      all[k].nat = Date.now();
      cacheSet("my-votes10b.json", JSON.stringify(all));
    }
    return data;
  }
  var dropNotesCache = (title) => {
    delete notesMem[dataKey(title)];
  };
  var forgetNotes = () => {
    for (const k of Object.keys(notesMem)) delete notesMem[k];
  };
  var notesCached = (title) => notesMem[dataKey(title)]?.data || null;
  async function loadNotes(title) {
    await dataReady();
    const k = dataKey(title);
    const hit = notesMem[k];
    if (hit && Date.now() - hit.at < 6e4) return hit.data;
    const r = notesViaSite || signedIn() ? await socialCall("notes", { m: k }).then((x) => ({ status: x.status, body: JSON.stringify(x.data) })) : await sendText(`${COMMUNITY_API}/v2/notes?m=${encodeURIComponent(k)}&d=${encodeURIComponent(deviceId())}`, { accept: "application/json" });
    if (r.status !== 200) throw new Error("貼文暫時讀不到");
    return keepNotes(k, JSON.parse(r.body));
  }
  async function notePost(path, title, body, fail) {
    await dataReady();
    const k = dataKey(title);
    const viaSite = signedIn() || notesViaSite && (path === "report" || path === "note-vote" || path === "note-reply");
    const r = viaSite ? await socialCall(path, { m: k, title: baseTitle(title), ...body }).then((x) => ({ status: x.status, body: JSON.stringify(x.data) })) : await sendText(`${COMMUNITY_API}/v2/${path}`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ m: k, d: deviceId(), ...body }) });
    if (r.status === 429) throw new Error("操作太頻繁，請稍後再試");
    if (r.status === 409) throw new Error("要先評分才能發文");
    if (r.status === 422) throw new Error(/too long/.test(r.body) ? `貼文最多 ${noteMax()} 個字` : /too many notes/.test(r.body) ? "同一部片最多發 5 則貼文，先刪掉一則再發" : /too many replies/.test(r.body) ? "這部片你回覆得太多了，先刪掉幾則再回" : /parent gone/.test(r.body) ? "你要回覆的那一則已經不在了" : /"gone"/.test(r.body) ? "這則貼文已經不在了" : /duplicate/.test(r.body) ? "這句你已經發過了" : "請移除連結或聯絡方式");
    if (r.status !== 200) throw new Error(fail);
    return keepNotes(k, JSON.parse(r.body));
  }
  var saveNote = (title, text, spoiler) => notePost("note", title, { x: String(text || "").trim(), sp: spoiler ? 1 : 0 }, "貼文沒有送出，請稍後再試");
  var addNote = (title, text, spoiler, replyTo = 0) => notePost(replyTo && (notesViaSite || signedIn()) ? "note-reply" : "note-add", title, { x: String(text || "").trim(), sp: spoiler ? 1 : 0, ...replyTo ? { r: replyTo } : {} }, "沒有送出，請稍後再試");
  var spoilNote = (title, id, sp) => notePost("note-spoil", title, { id, sp: sp ? 1 : 0 }, "沒有改成功，請稍後再試");
  var editNote = (title, id, text, spoiler) => notePost("note-edit", title, { id, x: String(text || "").trim(), sp: spoiler ? 1 : 0 }, "沒有改成功，請稍後再試");
  var deleteNote = (title, id) => notePost("note-del", title, { id }, "沒有刪掉，請稍後再試");
  var voteNote = (title, id, v) => notePost("note-vote", title, { id, v }, "沒有送出，請稍後再試");
  var reportNote = (title, id, why) => notePost("report", title, { id, why }, "檢舉沒有送出，請稍後再試");
  var feedbackLog = (f) => Array.isArray(f.log) ? f.log : f.reply || f.status && f.status !== "new" ? [{ at: f.rat || f.at, status: f.status, text: f.reply || "" }] : [];
  var FEEDBACK_MORE = 3;
  function feedbackMore(f) {
    const log = feedbackLog(f);
    if (!log.some((e) => !e.by && e.text)) return "";
    let n = 0;
    for (let i = log.length - 1; i >= 0 && log[i].by; i--) n++;
    return n < FEEDBACK_MORE && log.length < 30 ? "ok" : "wait";
  }
  function feedbackTime(at) {
    const p = (n) => String(n).padStart(2, "0"), d = new Date(at + 8 * 36e5);
    return `${String(d.getUTCFullYear()) === todayTPE().slice(0, 4) ? "" : d.getUTCFullYear() + "/"}${d.getUTCMonth() + 1}/${d.getUTCDate()} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`;
  }
  var FEEDBACK_CATS = [
    { id: "bug", label: "問題回報", hint: "哪一頁、做了什麼、看到什麼（例如：某間影城的場次打不開）" },
    { id: "data", label: "資料有誤", hint: "哪部片或哪間影城、哪裡不對（例如：場次時間、片名、片長、評分）" },
    { id: "idea", label: "功能建議", hint: "希望多什麼功能，或哪裡可以更好用" },
    { id: "other", label: "其他", hint: "想說的都可以寫" }
  ];
  var FEEDBACK_STATUS = { new: "已收到", doing: "處理中", done: "已處理", wont: "暫不處理" };
  var FEEDBACK_MAX = 500;
  var feedbackCat = (id) => FEEDBACK_CATS.find((c) => c.id === id)?.label || "其他";
  var feedbackMem = null;
  async function feedbackPost(path, body) {
    const r = await sendText(`${siteApi()}/api/feedback/${path}`, { accept: "application/json", "content-type": "application/json" }, { method: "POST", body: JSON.stringify({ d: deviceId(), ...signedIn() ? { token: accountToken() } : {}, ...body }) });
    if (r.status === 429) throw new Error(/too fast/.test(r.body) ? "送出太多次了，過 10 分鐘再試" : "今天送出的回饋已經到上限，明天再試");
    if (r.status !== 200 && path === "reply") {
      let m = "";
      try {
        m = r.status === 404 || r.status === 409 ? JSON.parse(r.body).error : "";
      } catch (_) {
      }
      throw new Error(m || "補充沒有送出，請稍後再試");
    }
    if (r.status !== 200) throw new Error(path === "send" ? "回饋沒有送出，請稍後再試" : "回饋暫時讀不到");
    const list = JSON.parse(r.body).list || [];
    feedbackMem = { at: Date.now(), list };
    if (list.length) cacheSet("feedback-mine.txt", "1");
    return list;
  }
  var sendFeedback = (cat, text, plat, ver, os = "") => feedbackPost("send", { cat, text, plat, ver, ...os ? { os } : {} });
  var replyFeedback = (id, text) => feedbackPost("reply", { id, text });
  function osDetect(h) {
    const ua = h.ua, two = (v) => (/^\d+(\.\d+)?/.exec(v) || [""])[0], pad = /iPad/.test(ua) || /Macintosh/.test(ua) && !!h.touch;
    if (pad || /iPhone|iPod/.test(ua)) {
      const name = pad ? "iPadOS" : "iOS", os = /OS (\d+)[_.](\d+)/.exec(/Macintosh/.test(ua) ? "" : ua), saf = /Version\/(\d+\.\d+)/.exec(ua);
      if (h.native) return `${name} ${two(h.native)}`;
      if (os && Number(os[1]) >= 26) return `${name} ${os[1]}.${os[2]}`;
      if (saf && (Number(saf[1].split(".")[0]) >= 26 || pad && !os)) return `${name} ${saf[1]}`;
      if (h.new26) return `${name} 26+`;
      return os ? `${name} ${os[1]}.${os[2]}` : name;
    }
    if (/Android/.test(ua)) {
      const v = two(h.chP === "Android" ? h.chV || "" : "") || (/Android 10; K\)/.test(ua) ? "" : (/Android (\d+(?:\.\d+)?)/.exec(ua) || [])[1] || "");
      return `Android ${v.replace(/\.0$/, "")}`.trim();
    }
    if (/Windows/.test(ua)) {
      const n = Number((h.chV || "").split(".")[0]);
      return h.chP === "Windows" && n ? n >= 13 ? "Windows 11" : "Windows 10" : "Windows";
    }
    if (/Macintosh/.test(ua)) return h.chP === "macOS" && two(h.chV || "") ? `macOS ${two(h.chV)}` : "macOS";
    return /Linux|CrOS/.test(ua) ? "Linux" : "";
  }
  var osLabel = (v) => v ? v.replace(/\+$/, " 以上") : "沒有附上";
  var OS_CHOICES = [
    ["iPhone", [27, 26, 18, 17, 16].map((n) => `iOS ${n}`)],
    ["iPad", [27, 26, 18, 17, 16].map((n) => `iPadOS ${n}`)],
    ["Android", [17, 16, 15, 14, 13, 12, 11, 10].map((n) => `Android ${n}`)],
    ["電腦", ["Windows 11", "Windows 10", "macOS", "Linux"]]
  ];
  function osMatch(pick, mine) {
    if (!pick || !mine) return true;
    const p = pick.split(" "), m = mine.split(" "), n = parseInt(p[1] || "", 10), k = parseInt(m[1] || "", 10);
    if (p[0] !== m[0]) return false;
    return !n || !k || (/\+$/.test(mine) ? n >= k : n === k);
  }
  async function loadMyFeedback(force = false) {
    if (!force && feedbackMem && Date.now() - feedbackMem.at < 6e5) return feedbackMem.list;
    return feedbackPost("mine", {});
  }
  var feedbackSent = () => cacheGet("feedback-mine.txt") === "1" || signedIn();
  function feedbackUnread(list) {
    const seen = Number(cacheGet("feedback-seen.txt")) || 0;
    return list.filter((f) => feedbackLog(f).some((e) => !e.by && e.at > seen)).length;
  }
  var feedbackNewNow = () => feedbackMem ? feedbackUnread(feedbackMem.list) : 0;
  var feedbackHere = () => cacheGet("feedback-mine.txt") === "1";
  var feedbackMarkSeen = () => cacheSet("feedback-seen.txt", String(Date.now()));
  var BOXOFFICE_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/dist/boxoffice.json";
  var boxMem = null;
  var boxData = null;
  function loadBoxOffice() {
    return boxMem ||= (async () => {
      const rel = loadBoxRelease();
      let old = null;
      try {
        const c = JSON.parse(cacheGet("boxoffice5.json") || "null");
        if (c && c.data) old = c.data;
        if (c && c.data && Date.now() - c.at < 6 * 36e5) {
          await rel;
          return c.data;
        }
      } catch (_) {
      }
      const r = await unlessDown(platform().fetchText(BOXOFFICE_URL + "?t=" + Math.floor(Date.now() / 36e5), { accept: "application/json" }), old).catch((e) => {
        if (old && netDown()) return null;
        throw e;
      });
      if (!r) {
        await rel;
        return old;
      }
      if (r.status !== 200) throw new Error("票房排行暫時讀不到");
      const data = JSON.parse(r.body);
      if (!data || !Array.isArray(data.list)) throw new Error("票房排行格式不對");
      cacheSet("boxoffice5.json", JSON.stringify({ at: Date.now(), data }));
      await rel;
      return data;
    })().then((d) => boxData = d).catch((e) => {
      boxMem = null;
      throw e;
    });
  }
  var BOXOFFICE_YEARS_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/dist/boxoffice-years.json";
  var boxYearsMem = null;
  function loadBoxOfficeFull() {
    return boxYearsMem ||= (async () => {
      const b = await loadBoxOffice();
      let years = null;
      let countries = [];
      let issuers = [];
      try {
        const c = JSON.parse(cacheGet("boxoffice-years3.json") || "null");
        if (c && c.years && c.end === b.end && usable(c.at, 6 * 36e5)) {
          years = c.years;
          countries = c.countries || [];
          issuers = c.issuers || [];
        }
      } catch (_) {
      }
      if (!years) {
        const r = await platform().fetchText(BOXOFFICE_YEARS_URL + "?t=" + Math.floor(Date.now() / 36e5), { accept: "application/json" });
        if (r.status !== 200) throw new Error("年度排行暫時讀不到");
        const d = JSON.parse(r.body);
        if (!d || typeof d.years !== "object") throw new Error("年度排行格式不對");
        years = d.years;
        countries = Array.isArray(d.countries) ? d.countries : [];
        issuers = Array.isArray(d.issuers) ? d.issuers : [];
        try {
          cacheSet("boxoffice-years3.json", JSON.stringify({ at: Date.now(), end: d.end, years, countries, issuers }));
        } catch (_) {
        }
      }
      const full = {};
      for (const y of Object.keys(years)) full[y] = years[y].map((x) => {
        const r = x;
        return { ...x, week: null, country: x.country || countries[r.c ?? -1] || "", issue: x.issue || issuers[r.d ?? -1] || "", tickets: x.tickets || r.k || 0 };
      });
      return boxFullLatest = { ...b, years: { ...b.years || {}, ...full } };
    })().catch(async (e) => {
      boxYearsMem = null;
      return loadBoxOffice();
    });
  }
  var BOXOFFICE_WEEKS_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/dist/boxoffice-weeks.json";
  var boxWeeksMem = null;
  function loadBoxOfficeWeeks() {
    return boxWeeksMem ||= (async () => {
      const b = await loadBoxOffice();
      let weeks = null;
      try {
        const c = JSON.parse(cacheGet("boxoffice-weeks.json") || "null");
        if (c && c.weeks && c.end === b.end && usable(c.at, 6 * 36e5)) weeks = c.weeks;
      } catch (_) {
      }
      if (!weeks) {
        const r = await platform().fetchText(BOXOFFICE_WEEKS_URL + "?t=" + Math.floor(Date.now() / 36e5), { accept: "application/json" });
        if (r.status !== 200) throw new Error("過去的週票房暫時讀不到");
        const d = JSON.parse(r.body);
        if (!d || !Array.isArray(d.weeks)) throw new Error("過去的週票房格式不對");
        weeks = d.weeks;
        cacheSet("boxoffice-weeks.json", JSON.stringify({ at: Date.now(), end: b.end, weeks }));
      }
      const weekLists = {};
      const known = {};
      const full = await loadBoxOfficeFull().catch(() => null);
      for (const y of Object.keys(full && full.years || {})) for (const x of full.years[y]) if (x.country || x.issue) known[`${x.name}|${x.release}`] = x;
      for (const x of b.list) if (x.country || x.issue) known[`${x.name}|${x.release}`] = x;
      for (const w of weeks) weekLists[w.end] = w.list.map((x) => {
        const k = known[`${x.name}|${x.release}`];
        return { ...x, country: x.country || k && k.country || "", issue: x.issue || k && k.issue || "" };
      });
      return { ...b, weekLists };
    })().catch(async () => {
      boxWeeksMem = null;
      return loadBoxOffice();
    });
  }
  function boxWeekOptions(b) {
    if (b.mode !== "week") return [];
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    const all = (b.weeks && b.weeks.length ? b.weeks : [{ start: b.start, end: b.end }]).slice().sort((x, y) => y.end.localeCompare(x.end));
    return all.map((w) => {
      const ago = Math.round((Date.parse(b.end) - Date.parse(w.end)) / (7 * 864e5));
      return { id: w.end, label: `${md(w.start)}–${md(w.end)}`, note: ago <= 0 ? "最新" : ago === 1 ? "上週" : `${ago} 週前` };
    });
  }
  function boxWeekPicked(b, week) {
    const opts = boxWeekOptions(b);
    const id = week && opts.some((o) => o.id === week) ? week : b.end;
    return { id, past: id !== b.end };
  }
  function money(n) {
    if (n >= 1e8) return (n / 1e8).toFixed(2).replace(/\.?0+$/, "") + " 億";
    if (n >= 1e4) return String(Math.round(n / 1e4)).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " 萬";
    return String(Math.round(n)) + " 元";
  }
  function matchBoxOffice(name, movies) {
    const k = communityKey(name);
    return movies.find((m) => communityKey(m.title) === k);
  }
  function boxOfficeNote(b) {
    return b.list.some((x) => x.since) ? "標「上映至今」的是官方這週才第一次列入的新片：沒有上週的數字可以相減，排名用的是上映以來的累計，會比單週多。" : "";
  }
  function boxMatcher(movies) {
    const map = {};
    for (const m of movies) map[communityKey(m.title)] ||= m;
    return (name) => map[communityKey(name)];
  }
  function boxOfficeLabel(b) {
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    return b.mode === "week" ? `${md(b.start)}–${md(b.end)} 全台週票房` : `近期上映電影累計票房（截至 ${md(b.end)}）`;
  }
  var VERSION_URL = "https://raw.githubusercontent.com/morgan91204/scriptable-movie-schedule/main/dist/version.json";
  var SCRIPTING_IMPORT_URL = "https://www.scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fmorgan91204%2Fscriptable-movie-schedule%2Ftree%2Fmain%2Fscripting%22%5D";
  var verNum = (v) => Number(String(v || "").replace(/\D/g, "")) || 0;
  async function checkLatest(current2) {
    try {
      const r = await platform().fetchText(VERSION_URL + "?t=" + Date.now(), { accept: "application/json" });
      if (r.status < 200 || r.status >= 300) return null;
      const latest = String(JSON.parse(r.body).version || "");
      if (!latest) return null;
      return { latest, isLatest: verNum(current2) >= verNum(latest) };
    } catch (_) {
      return null;
    }
  }
  var CINEMA_APPS = [
    { re: /威秀|MUVIE|^vscinemas/i, name: "威秀影城", id: "6761522320", schemes: ["vscinemas", "vieshow", "vieshowcinemas", "com.vieshow.vscinemas"] },
    { re: /秀泰|^showtimes/i, name: "秀泰影城", id: "1152850053", schemes: ["showtimes", "showtimescinema", "maimaishowtimes", "tw.com.maimai.showtimes"] },
    { re: /國賓|^ambassador/i, name: "國賓看電影", id: "435465064", schemes: ["ambassador", "ambassadorlookmovie", "ambassadortheatres", "ambassadorcinemas", "ambassadorapp", "lookmovie", "langshin", "tw.com.langshin.AmbassadorLookMovie", "tw.com.langshin.ambassadorlookmovie"] },
    { re: /新光影城|^skcinemas/i, name: "新光影城", id: "6747376383", schemes: ["skcinemas", "skcinema", "com.bonjays.skcinema.test", "com.bonjays.skcinema"] },
    { re: /美麗新/, name: "美麗新影城", id: "581548701", schemes: ["miramarcinemas", "miramarcinemasbookingonline", "tw.com.miramarcinemas.MiramarCinemasBookingOnline"] },
    { re: /美麗華|^miramar/i, name: "美麗華影城", id: "1446574681", schemes: ["miramar", "mirmar", "miramarcinema", "com.movie.Mirmar"] },
    { re: /喜樂時代|^centuryasia/i, name: "喜樂時代影城", id: "6751645458", schemes: ["centuryasia", "century-asia", "com.century-asia.app"] },
    { re: /樂聲|^lux$/i, name: "樂聲影城", id: "833368283", schemes: ["luxcinema", "lux", "com.studiow.luxcinema"] },
    { re: /百老匯/, name: "龍祥百老匯影城", id: "6446755867", schemes: ["broadwaycinemas", "broadway", "com.broadwaycinemas.app"] }
  ];
  function cinemaApp(c) {
    const a = CINEMA_APPS.find((x) => x.re.test(c.name) || x.re.test(c.id));
    return a ? { name: a.name, id: a.id, url: `itms-apps://apps.apple.com/tw/app/id${a.id}`, schemes: a.schemes } : null;
  }
  async function bookingUrl(p) {
    if (p.booking) return p.booking;
    try {
      return (await datesOf(p.cinema)).site || p.cinema.url;
    } catch (_) {
      return p.cinema.url;
    }
  }
  function shareText(p, start, end, seat, app = "apple") {
    const maps = mapsUrl(p.cinema.name, p.address, app, true);
    return [
      `🎬 ${p.movie.title}`,
      `🕒 ${fmtShow(start)}${end ? ` – ${fmt(end).slice(-5)}` : ""}`,
      `📍 ${p.cinema.name}（${p.version.label}）`,
      seat ? `💺 ${seat}` : "",
      p.address ? `🏠 ${p.address}` : "",
      `🗺 ${maps}`
    ].filter(Boolean).join("\n");
  }
  var briefAsked = {};
  var briefJob = null;
  var briefWant = [];
  function tvNeed(keys) {
    const now = Date.now();
    for (const k of keys) {
      const id = typeof k === "number" ? k : tvId(k), b = id ? tvKnown(id) : null;
      if (!id || b && b.p || briefAsked[id] && now - briefAsked[id] < 6e5 || briefWant.includes(id)) continue;
      briefWant.push(id);
    }
    if (!briefWant.length) return briefJob;
    if (briefJob) return briefJob;
    briefJob = (async () => {
      await new Promise((r) => Promise.resolve().then(() => r()));
      while (briefWant.length) {
        const ids = briefWant.splice(0, 60);
        for (const id of ids) briefAsked[id] = Date.now();
        try {
          const r = await social("tv-brief", { ids });
          for (const b of Object.values(r.shows || {})) if (b && b.id > 0 && b.t) tvNote(b);
        } catch (_) {
        }
      }
    })().finally(() => {
      briefJob = null;
    });
    return briefJob;
  }
  async function tvThumbUrl(key, w = 185) {
    let b = tvKnown(key);
    if (!b || !b.p) {
      await tvNeed([key]);
      b = tvKnown(key);
    }
    return b && b.p && /^\/[\w.-]+$/.test(b.p) ? `https://image.tmdb.org/t/p/w${w}${b.p}` : "";
  }

  // ios/bridge.ts
  var native = (name, payload = {}) => webkit.messageHandlers.native.postMessage({ name, ...payload });
  var cache = {};
  async function boxOffice(by, years, query, limit, week, country) {
    const load = by === "year" ? loadBoxOfficeFull() : (by || "week") === "week" && week ? loadBoxOfficeWeeks() : loadBoxOffice();
    const [b, all] = await Promise.all([load, loadMovies().catch(() => [])]);
    const sorts = boxSorts(b);
    const sort = sorts.some((x) => x.id === by) ? by : "week";
    const picked = boxYearsPicked(b, years || []);
    const wk = boxWeekPicked(b, week || "");
    const pastWeek = sort === "week" && wk.past;
    const match = boxMatcher(all);
    const k = (query || "").trim().toLowerCase();
    const everyone = boxOfficeBy(b, sort, picked, wk.id);
    const countries = boxCountries(everyone);
    const land = boxCountriesPicked(countries, Array.isArray(country) ? country : []);
    const found = boxByCountry(everyone, land).map((x) => ({ x, m: match(x.name) || null })).filter(({ x, m }) => !k || `${x.name} ${m?.en || ""}`.toLowerCase().includes(k));
    const paged = sort === "year";
    const rows = (paged ? found.slice(0, limit || BOX_PAGE) : found).map(({ x, m }) => ({ x, m, lines: boxOfficeLines(x, sort, pastWeek), light: (paged || pastWeek) && !m }));
    return {
      label: boxOfficeTitle(b, sort, picked, wk.id) + boxCountryTag(land),
      countryNote: BOX_COUNTRY_NOTE,
      source: b.source,
      footer: boxOfficeFooter(b, sort, picked, wk.id),
      sorts,
      sort,
      years: boxYears(b),
      selYears: picked,
      // 年度排行可以選的年份、實際採用的年份
      weeks: boxWeekOptions(b),
      selWeek: wk.id,
      // 週票房可以選的週次、實際採用的那一週
      countries: countries.map((c) => ({ id: c.id, label: `${c.id}（${c.count} 部）` })),
      selCountries: land,
      everyone: everyone.length,
      // 國別篩選
      total: found.length,
      // 符合條件的總數（比 rows 多的話還有下一批）
      rows
    };
  }
  async function filmList(scope, sort, years, query, limit, week, country, asc, rate) {
    const board = await loadMovieBoard({ sort: scope === "year" ? "year" : sort, years: years || [], week: week || "", countries: Array.isArray(country) ? country : [], query, asc: !!asc, rate });
    return {
      ...board,
      countries: board.countries.map((c) => ({ id: c.id, label: `${c.id}（${c.count} 部）` })),
      countryNote: BOX_COUNTRY_NOTE,
      total: board.entries.length,
      // 符合條件的總數（比 entries 多的話還有下一批）
      entries: board.paged ? board.entries.slice(0, limit || BOX_PAGE) : board.entries
      // 年度有好幾千列：一次只回傳 limit 列
    };
  }
  async function soonList(query) {
    return loadSoonBoard(query || "");
  }
  async function nowShowing(scope, date, winId, format) {
    const win = WINDOWS.find((w) => w.id === winId) || WINDOWS[WINDOWS.length - 1];
    const { hits, failed, noData } = await findShowtimes(scope, date, win, format || "");
    return { groups: groupByMovie(hits), failed, noData };
  }
  async function nowShowingMulti(scope, dates, winIds, formats) {
    const { hits, failed, noData } = await findShowtimesMulti(scope, dates, winIds, formats);
    return { groups: await linkMovies(groupByMovie(hits)), failed, noData, label: multiLabel(dates, winIds) };
  }
  async function nearby(lat, lng, limit) {
    return nearest(await loadCinemas(), { lat, lng }, limit || 20);
  }
  async function patchSettings(patch) {
    saveSettings({ ...await loadSettings(), ...patch });
    return true;
  }
  async function fillMovie(slug, date, ids) {
    return fillMovieDay(await movieDay(slug, date || void 0), ids);
  }
  async function movieBoard2(slug, dates, cities, formats, favIds, fill) {
    const base = await movieDay(slug, void 0);
    const today = todayTPE();
    const future = base.dates.filter((d) => d >= today);
    const allDates = future.length ? future : [base.date];
    const picked = dates.filter((d) => allDates.indexOf(d) >= 0);
    const selDates = picked.length ? picked.slice().sort() : [allDates.indexOf(base.date) >= 0 ? base.date : allDates[0]];
    const days = await movieDays(slug, selDates);
    const rank = (c) => CITY_ORDER.indexOf(c) + 1 || 99;
    const allCities = Array.from(new Set(days.flatMap((x) => x.cinemas.map((c) => c.city)))).sort((a, b) => rank(a) - rank(b));
    const selCities = cities.filter((c) => allCities.indexOf(c) >= 0);
    if (fill)
      for (const day of days) {
        const ids = day.cinemas.filter((c) => (!selCities.length || selCities.indexOf(c.city) >= 0) && (!favIds || favIds.indexOf(c.id) >= 0)).map((c) => c.id);
        if (!movieDayFilled(day, ids)) await fillMovieDay(day, ids).catch(() => day);
      }
    const available = FORMATS.filter((f) => days.some((x) => x.cinemas.some((c) => c.versions.some((v) => formatsOf(v.label).indexOf(f) >= 0))));
    const selFormats = formats.filter((f) => available.indexOf(f) >= 0);
    const rows = movieRows(days, { cities: selCities, formats: selFormats, favIds }).map((r) => ({ date: r.date, cinema: r.cinema }));
    return { title: base.title, rating: base.rating, runtime: base.runtime, release: base.release || "", intro: movieAbout(base).text, credits: movieAbout(base).credits, total: base.cinemas.length, dates: allDates, selDates, cities: allCities, formats: available, rows };
  }
  async function festivalBoard(festId, date, year = 0, query = "", tab = "") {
    const list = await loadFestivals(year || void 0);
    const years = festivalYears();
    const pick = festivalPick(list, tab, festId);
    const f = pick.f || list[0];
    if (!f) return { festivals: [], groups: [], tabs: [], tab: "", items: [], years, year: 0, note: "", id: "", name: "", range: "", footer: "", dates: [], date: "", day: [] };
    const dates = festivalDates(f);
    const d = dates.indexOf(date) >= 0 ? date : festivalDefaultDate(f);
    const item = (x) => ({ id: x.id, name: `${x.name}（${festivalChipNote(x)}）` });
    return {
      festivals: list.map(item),
      groups: festivalGroups(list).map((g) => ({ title: g.title, past: g.past, items: g.items.map(item) })),
      tabs: pick.tabs.map((t) => ({ id: t.id, label: `${t.label}（${t.count}）` })),
      tab: pick.tab,
      items: pick.items.map(item),
      years,
      year: Number(list[0].end.slice(0, 4)),
      note: festivalNote(list),
      id: f.id,
      name: f.name,
      range: festivalStatusLine(f),
      past: festivalState(f) === "past",
      footer: festivalFooter(f),
      dates,
      date: d,
      hits: query.trim() ? festivalSearch(list, query).map((x) => ({ festId: x.f.id, film: x.film, lines: festivalSearchLines(x.f, x.film, x.sessions) })) : [],
      day: festivalDay(f, d).map(({ film, sessions }) => ({ film, count: sessions.length, lines: festivalLines(film, sessions) }))
    };
  }
  async function festivalFilm(festId, filmId) {
    const [f, cinemas] = await Promise.all([festivalFind(festId), loadCinemas().catch(() => [])]);
    if (!f) return null;
    const film = f.films.find((x) => x.id === filmId);
    if (!film) return null;
    return {
      name: `${f.name}（${festivalStateLabel(f)}）`,
      film,
      past: festivalState(f) === "past",
      trailerUrl: festivalTrailer(film).url,
      trailerLabel: festivalTrailer(film).label,
      source: f.source,
      sessions: festivalFilmSessions(f, filmId).map((x) => ({ date: x.date, time: x.time, place: festivalPlace(x), room: x.room, ticket: x.ticket || film.url, cinema: festivalCinema(x, cinemas, f) }))
    };
  }
  var formatList = () => FORMATS;
  var extra = { boxOffice, filmList, soonList, nowShowing, nowShowingMulti, movieBoard: movieBoard2, festivalBoard, festivalFilm, nearby, patchSettings, fillMovie, formatList };
  var BRIDGE_LEVEL = 2;
  globalThis.MS = {
    version: "2027.01.02-1456",
    level: BRIDGE_LEVEL,
    init(saved) {
      cache = saved || {};
      setPlatform({
        fetchText: (url, headers, opts) => native("fetch", { url, headers, method: opts?.method || "GET", body: opts?.body || "" }),
        runInWebView: async (body) => new Function(body)(),
        // 這裡本來就在 WebView 裡，有 DOMParser
        loadSettingsJSON: async () => await native("settingsGet") || null,
        saveSettingsJSON: (json) => {
          native("settingsSet", { value: json });
        },
        cacheGet: (name) => cache[name] ?? null,
        cacheSet: (name, value) => {
          cache[name] = value;
          native("cacheSet", { key: name, value });
        },
        cachedImage: () => null,
        // 圖片由原生端自己快取
        cacheImage: async () => null
      });
    },
    /** 呼叫資料層函式；回傳 JSON：{ ok: 結果 } 或 { err: 原因 } */
    async call(fn, args) {
      try {
        const f = extra[fn] || core_exports[fn];
        if (typeof f !== "function") throw new Error("沒有這個函式：" + fn);
        const r = await f(...args || []);
        return JSON.stringify({ ok: r === void 0 ? null : r });
      } catch (e) {
        return JSON.stringify({ err: String(e?.message || e) });
      }
    }
  };
})();
