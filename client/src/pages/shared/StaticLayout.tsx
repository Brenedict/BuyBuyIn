// General Imports
import { Outlet, useLocation } from "react-router";
import "../../index.css";

// Components
import { NavBar } from "../../components/NavBar";
import { NotificationPopup } from "../../components/popups/global/NotificationPopup";
import { AppBackground } from "../../components/AppBackground";

// Context
import { useGlobalContext } from "./AccessValidator";

function getPageKey(pathname: string) {
    const segments = pathname.split("/").filter(Boolean);
    // Main app pages are /<role>/<page>; keep that stable so popup child routes
    // (e.g. /hq-admin/catalogue/product/add) don't remount the page wrapper.
    return "/" + segments.slice(0, 2).join("/");
}

function StaticLayout() {
    const { user } = useGlobalContext();
    const location = useLocation();
    const role = user?.role;

    // The auth layer already redirects anonymous visitors, so this is just a
    // safety net. Rendering nothing beats defaulting the role and handing an
    // unknown value to NavBar, which indexes NavItems by it.
    if (!role) return null;

    const pageKey = getPageKey(location.pathname);

    return (
        <main className="relative flex h-screen w-screen min-w-[1024px] flex-col overflow-hidden bg-off-white antialiased">
            <AppBackground />

            {/* Insert Nav */}
            <div className="relative z-20">
                <NavBar role={role}></NavBar>
            </div>

            <section className="relative z-10 grow overflow-y-auto overscroll-y-auto p-8">
                <div key={pageKey} className="page-enter min-h-full">
                    <Outlet />
                </div>
            </section>

            <NotificationPopup />
        </main>
    );
}

export default StaticLayout;
