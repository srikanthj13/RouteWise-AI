import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";

export type DashboardNavigationContextType = {
  activeSection: string;
  pathname: string; // alias for activeSection
  navigate: (sectionId: string) => void;
  scrollToSection: (sectionId: string) => void;
  containerRef?: React.RefObject<HTMLElement | null>;
};

const DashboardNavigationContext = createContext<DashboardNavigationContextType | null>(
  null,
);

export function DashboardNavigationProvider({
  children,
  initialSection = "overview",
  onSectionChange,
}: {
  children: ReactNode;
  initialSection?: string;
  onSectionChange?: (section: string) => void;
}) {
  const [activeSection, setActiveSection] = useState(initialSection);

  const scrollToSection = useCallback(
    (sectionId: string) => {
      // Strip leading slash or hash if present
      const cleanId = sectionId.replace(/^[/#]+/, "");
      setActiveSection(cleanId);
      onSectionChange?.(cleanId);

      const scrollContainer = document.getElementById("dashboard-scroll-container");
      if (scrollContainer) {
        scrollContainer.scrollTop = 0;
      }
    },
    [onSectionChange]
  );

  const navigate = useCallback(
    (targetPath: string) => {
      scrollToSection(targetPath);
    },
    [scrollToSection]
  );

  const value = useMemo(
    () => ({
      activeSection,
      pathname: activeSection,
      navigate,
      scrollToSection,
    }),
    [activeSection, navigate, scrollToSection]
  );

  return (
    <DashboardNavigationContext.Provider value={value}>
      {children}
    </DashboardNavigationContext.Provider>
  );
}

export function useDashboardNavigation() {
  const context = useContext(DashboardNavigationContext);
  if (!context) {
    throw new Error(
      "useDashboardNavigation must be used within DashboardNavigationProvider",
    );
  }
  return context;
}

export function DashboardLink({
  href,
  onClick,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const { navigate } = useDashboardNavigation();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();
    navigate(href);
  }

  return <a href={href} onClick={handleClick} {...props} />;
}
