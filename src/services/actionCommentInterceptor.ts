import axios from "axios";
import { requestActionComment } from "./actionComment";
import { tokenStore } from "./tokenStore";

let interceptorInstalled = false;

export const installActionCommentInterceptor = (): void => {
    if (interceptorInstalled) return;
    interceptorInstalled = true;

    axios.interceptors.request.use(async (config) => {
        const method = config.method?.toLowerCase();
        if (!tokenStore.get() || !method || !["post", "put", "patch", "delete"].includes(method)) {
            return config;
        }

        const comment = await requestActionComment();
        if (comment) config.headers.set("X-Action-Comment", comment.slice(0, 2000));
        return config;
    });
};
