import { Suspense, useDeferredValue } from "react";
import { SidebarProvider, useSidebar } from "../context/SidebarContext";
import { Outlet, useLocation } from "react-router-dom";
import AppHeader from "./AppHeader";
import Backdrop from "./Backdrop";
import AppSidebar from "./AppSidebar";
import { useDelayedTrue } from "../hooks/useDelayedTrue";
import { RouteLoadingOverlay } from "../components/common/RouteLoadingOverlay";
import { shouldShowRouteLoadingOverlay } from "./routeLoading";

const ROUTE_OVERLAY_DELAY_MS = 150;

const LayoutContent: React.FC = () => {
  const { isExpanded } = useSidebar();
  const location = useLocation();
  const deferredLocation = useDeferredValue(location);
  const isRouteTransitioning = shouldShowRouteLoadingOverlay(
    location,
    deferredLocation,
  );
  const showRouteOverlay = useDelayedTrue(
    isRouteTransitioning,
    ROUTE_OVERLAY_DELAY_MS,
  );
  return (
    <div className="app-shell app-shell-canvas flex min-h-screen min-w-0 transition-colors duration-300">
      <AppSidebar />
      <Backdrop />
      <div
        className={`flex min-h-screen w-full min-w-0 flex-1 flex-col ${
          isExpanded
            ? "lg:pl-[var(--sidebar-width)]"
            : "lg:pl-[var(--sidebar-collapsed)]"
        }`}
      >
        <AppHeader />
        <main className="relative mx-auto w-full min-w-0 max-w-full flex-1 space-y-4 overflow-x-clip px-4 pb-4 pt-20 md:px-5 md:pb-5 md:pt-[84px] lg:px-6 lg:pb-5 lg:pt-[84px]">
          {showRouteOverlay ? <RouteLoadingOverlay /> : null}
          <div
            className={`relative min-h-48 ${
              showRouteOverlay
                ? "pointer-events-none opacity-40"
                : "opacity-100"
            }`}
            aria-busy={showRouteOverlay}
          >
            <Suspense fallback={<RouteLoadingOverlay />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
};

const AppLayout: React.FC = () => {
  return (
    <SidebarProvider>
      <LayoutContent />
    </SidebarProvider>
  );
};

export default AppLayout;
