import { useNavigate, useLocation } from "react-router";

function useNavigatePage() {
    const navigate = useNavigate();
    const location = useLocation();

    return (route?: string, keepQuery = true) => {
        // If called without parameters, safely go up one level (e.g. close the modal)
        if (route === undefined) {
            // ".." goes up one segment. We append location.search to keep queries.
            navigate(`..${location.search}`, { relative: "path" });
            return;
        }

        // Handle standard string-based route navigation
        if (keepQuery && location.search) {
            const qIndex = route.indexOf("?");
            if (qIndex !== -1) {
                const routePath = route.slice(0, qIndex);
                const routeQuery = route.slice(qIndex + 1);
                const merged = new URLSearchParams(location.search);
                const routeParams = new URLSearchParams(routeQuery);
                const routeKeys = new Set<string>();
                routeParams.forEach((_, key) => routeKeys.add(key));
                routeKeys.forEach((key) => merged.delete(key));
                routeParams.forEach((value, key) => {
                    merged.append(key, value);
                });
                const mergedStr = merged.toString();
                route = mergedStr ? `${routePath}?${mergedStr}` : routePath;
            } else {
                route = `${route}${location.search}`;
            }
        }

        navigate(route, { state: { backgroundLocation: location } });
    };
}

export default useNavigatePage;
