import type { ShouldRevalidateFunction, ShouldRevalidateFunctionArgs } from "react-router";

/**
 * Builds a route `shouldRevalidate` that only re-runs the loader when the navigation can actually change the
 * loaded data.
 *
 * React Router re-runs loaders on any search-param change by default, which defeats client-side
 * filtering/pagination driven by `?search=`, `?page=`, etc. On the same pathname with the same route
 * params, this opt-out revalidates only when one of `triggerSearchKeys` changed value.
 *
 * Always:
 * - skips on failed actions (`actionStatus >= 400`, matching the router default),
 * - revalidates on action/fetcher submissions (`formMethod`/`formAction` present), and
 * - revalidates on explicit `revalidator.revalidate()` (identical href).
 *
 * On pathname or route-param changes it defers to `defaultShouldRevalidate` instead of forcing `true`.
 * That is safe — and saves the parent-list fetch on plain popup open/cancel-close — because in React
 * Router v8 `getMatchesToLoad` computes the default per match: a genuinely new match (or missing loader
 * data) force-loads regardless of `shouldRevalidate`, while an already-matched parent defaults to `false`
 * when the search is unchanged, and to `true` when the search changed, the route instance changed, or
 * revalidation is required.
 *
 * Mutations cannot go stale under this deferral: every app mutation is a router action (no fetchers or
 * client-side mutations), and an action redirect carries its submission into the redirect navigation —
 * 307/308 explicitly, other redirects via the loading navigation — so `formMethod`/`formAction` are
 * present in these args (and `isRevalidationRequired` makes the default `true` too). That covers both
 * redirects back to the parent list (with `?NOTIF=`/`?ERROR=`) and the BM offer-status toggle, which
 * redirects to the same popup URL and so refreshes the parent list underneath the still-open popup;
 * closing that popup afterwards is a plain navigation the already-fresh list can skip. A
 * notification-only change on the same pathname — e.g. `NotificationPopup` stripping `NOTIF` via a
 * replace navigation — likewise skips the loader via the search-only branch below.
 */
export function createShouldRevalidate(triggerSearchKeys: string[] = []): ShouldRevalidateFunction {
    return ({
        currentUrl,
        nextUrl,
        currentParams,
        nextParams,
        formMethod,
        formAction,
        actionStatus,
        defaultShouldRevalidate,
    }) => {
        // Match the router's default: failed actions skip revalidation.
        if (actionStatus !== undefined && actionStatus >= 400) return false;

        // Action/fetcher submission (incl. the redirect navigation that follows it): data may have mutated.
        if (formMethod || formAction) return true;

        // Explicit revalidate() (or same-URL navigation): urls are identical.
        if (currentUrl.href === nextUrl.href) return true;

        // Different page (incl. popup open/close) or different route params: trust the router's per-match
        // default — `false` for an unchanged parent match, `true` for new instances/search changes.
        if (currentUrl.pathname !== nextUrl.pathname || hasParamChanges(currentParams, nextParams)) {
            return defaultShouldRevalidate ?? true;
        }

        // Same pathname + params: only the search string may have changed.
        return triggerSearchKeys.some((key) => currentUrl.searchParams.get(key) !== nextUrl.searchParams.get(key));
    };
}

/** Convenience for list routes whose loader ignores every search param (client-side search/pagination). */
export const shouldRevalidateListRoute: ShouldRevalidateFunction = createShouldRevalidate([]);

function hasParamChanges(
    currentParams: ShouldRevalidateFunctionArgs["currentParams"],
    nextParams: ShouldRevalidateFunctionArgs["nextParams"]
): boolean {
    const keys = new Set([...Object.keys(currentParams), ...Object.keys(nextParams)]);
    return [...keys].some((key) => currentParams[key] !== nextParams[key]);
}
