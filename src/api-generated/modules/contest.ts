// This file is generated automatically, do NOT modify it.

/// <reference path="../types.d.ts" />

import { createGetApi, createPostApi } from "@/api";

export const queryContests = createPostApi<ApiTypes.QueryContestsRequestDto, ApiTypes.QueryContestsResponseDto>(
  "contest/queryContests",
  false
);
export const queryContestsByProblemId = createPostApi<
  ApiTypes.QueryContestsByProblemIdDto,
  ApiTypes.QueryContestsByProblemIdResponseDto
>("contest/queryContestsByProblemId", false);
export const getContest = createPostApi<ApiTypes.GetContestRequestDto, ApiTypes.GetContestResponseDto>(
  "contest/getContest",
  false
);
export const saveContestParticipation = createPostApi<
  ApiTypes.SaveContestParticipationRequestDto,
  ApiTypes.SaveContestParticipationResponseDto
>("contest/saveContestParticipation", false);
export const saveContest = createPostApi<ApiTypes.SaveContestRequestDto, ApiTypes.SaveContestResponseDto>(
  "contest/saveContest",
  false
);
export const getContestRanklist = createPostApi<
  ApiTypes.GetContestRanklistRequestDto,
  ApiTypes.GetContestRanklistResponseDto
>("contest/getContestRanklist", false);
export const getContestProblem = createPostApi<
  ApiTypes.GetContestProblemRequestDto,
  ApiTypes.GetContestProblemResponseDto
>("contest/getContestProblem", false);
