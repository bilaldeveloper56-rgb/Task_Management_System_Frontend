import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";

export const teamApi = createApi({
  reducerPath: "teamApi",
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
    credentials: "include",
  }),
  endpoints: (builder) => ({
    getMyTeam: builder.query({
      query: () => ({
        url: "/users/my-team",
        method: "GET",
      }),
    }),
  }),
});

export const { useGetMyTeamQuery } = teamApi;
