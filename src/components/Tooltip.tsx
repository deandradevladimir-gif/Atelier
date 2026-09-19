export const Tooltip = ({ children, content }: { children: React.ReactNode; content: React.ReactNode }) => {
  return (
    <div className="relative group inline-block">
      {children}
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-[100]">
        <div className="bg-black/90 border border-gvault-ornate/50 text-white text-xs p-2 whitespace-nowrap shadow-xl">
          {content}
        </div>
      </div>
    </div>
  );
};
