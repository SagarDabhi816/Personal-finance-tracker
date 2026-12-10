import { useSidebar } from "../context/SidebarContext";

const Backdrop: React.FC = () => {
  const { isMobileOpen, closeSidebar } = useSidebar();

  if (!isMobileOpen) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] transition-opacity duration-300 lg:hidden"
      onClick={closeSidebar}
      aria-hidden="true"
    />
  );
};

export default Backdrop;
