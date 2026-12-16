import { createServerFn } from "@tanstack/react-start";

import { fetchFeedRows } from "./feed.server";

export const getFeed = createServerFn({ method: "GET" }).handler(async () => fetchFeedRows());
