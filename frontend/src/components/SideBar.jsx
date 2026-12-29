import { useEffect, useState } from 'react';
import { RiMessage3Line, RiMenuFoldLine, RiMenuUnfoldLine, RiSettings4Line, RiLogoutBoxLine, RiCloseLine } from 'react-icons/ri';
import { TbSquareRoundedPlus } from 'react-icons/tb';

const SideBar = ({ conversations = [], activeConversationId, onNewChat, onSelectConversation, onLogout, onOpenSettings, isMobileOpen = false, onCloseMobile, userData }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(256);
  const [isResizing, setIsResizing] = useState(false);
  const [isLogoutPromptOpen, setIsLogoutPromptOpen] = useState(false);

  useEffect(() => {
    if (isMobileOpen) setIsCollapsed(false);
  }, [isMobileOpen]);

  useEffect(() => {
    if (!isMobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onCloseMobile?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileOpen, onCloseMobile]);

  const startResizing = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsResizing(true);
  };

  const resizeSidebar = (event) => {
    if (!isResizing) return;

    const sidebarLeft = event.currentTarget.parentElement.getBoundingClientRect().left;
    setSidebarWidth(Math.min(420, Math.max(224, event.clientX - sidebarLeft)));
  };

  const stopResizing = () => {
    setIsResizing(false);
  };

  const handleResizeKeyDown = (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 16 : -16;
    setSidebarWidth((width) => Math.min(420, Math.max(224, width + direction)));
  };

  const handleLogoutDialogKeyDown = (event) => {
    if (event.key === 'Escape') {
      setIsLogoutPromptOpen(false);
    }
  };

  return (
    <>
      {isMobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/55 md:hidden"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
        />
      )}
      <aside
        className={`${
          isMobileOpen
            ? 'fixed inset-y-0 left-0 z-50 flex md:relative md:inset-auto md:z-auto'
            : 'hidden md:relative md:flex'
        } h-full flex-shrink-0 flex-col border-r border-[#3f3f3f] bg-[#212121] ${
          isResizing ? '' : 'transition-[width] duration-200 ease-out'
        }`}
        style={{ width: isMobileOpen ? 'min(18rem, calc(100vw - 3rem))' : isCollapsed ? 64 : sidebarWidth }}
      >
      
      {isCollapsed ? (
        // Collapsed Sidebar - Icon-only vertical layout
        <div className="flex h-full flex-col items-center gap-1.5 py-3">
          {/* Logo */}
          <button
            onClick={() => setIsCollapsed(false)}
            className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg text-[#ececf1] transition-colors hover:bg-[#2f2f2f]"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <RiMenuUnfoldLine size={20} />
          </button>

          {/* New Chat */}
          <button
            onClick={() => {
              onNewChat?.();
              onCloseMobile?.();
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#3f3f3f] bg-[#2f2f2f] text-[#ececf1] transition-colors hover:border-[#565869] hover:bg-[#3f3f3f]"
            title="New chat"
            aria-label="New chat"
          >
            <TbSquareRoundedPlus size={22} />
          </button>

          {/* Recent Conversations */}
          <div className="my-2 flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto px-2">
            {conversations.slice(0, 10).map((conv) => (
              <button
                key={conv._id}
                onClick={() => {
                  onSelectConversation?.(conv._id);
                  onCloseMobile?.();
                }}
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg transition-colors ${
                  activeConversationId === conv._id
                    ? 'bg-[#2f2f2f] text-[#ececf1]'
                    : 'text-[#8e8ea0] hover:bg-[#2f2f2f] hover:text-[#ececf1]'
                }`}
                title={conv.title || 'New Chat'}
                aria-label={`Open conversation: ${conv.title || 'New Chat'}`}
              >
                <RiMessage3Line size={18} />
              </button>
            ))}
          </div>

          {/* User Avatar */}
          <div className="mt-2 flex h-9 w-9 items-center justify-center rounded-sm" title={userData?.name || 'User'}>
            {userData?.avatar ? (
              <img
                src={userData.avatar}
                alt={userData.name}
                className="h-9 w-9 rounded-sm border border-[#565869] object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-[#5436da] text-sm font-semibold text-white">
                {userData?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-[#ececf1]"
            title="Settings"
            aria-label="Settings"
          >
            <RiSettings4Line size={18} />
          </button>
          <button
            onClick={() => setIsLogoutPromptOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-red-400"
            title="Logout"
            aria-label="Logout"
          >
            <RiLogoutBoxLine size={18} />
          </button>
        </div>
      ) : (
        // Expanded Sidebar - Full layout
        <>
          {/* Header with Logo and Toggle */}
          <div className="flex items-center justify-between px-3 py-3">
            <button
              onClick={() => {
                onNewChat?.();
                onCloseMobile?.();
              }}
              className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#3f3f3f] bg-[#2f2f2f] px-3 py-2 text-left text-sm font-medium text-[#ececf1] transition-colors hover:border-[#565869] hover:bg-[#3f3f3f]"
            >
              <TbSquareRoundedPlus size={20} className="flex-shrink-0 text-[#c5c5d2]" />
              <span className="truncate">New chat</span>
            </button>

            <div className="flex flex-shrink-0 items-center">
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-[#ececf1] md:hidden"
                aria-label="Close navigation menu"
              >
                <RiCloseLine size={19} />
              </button>
              <button
                type="button"
                onClick={() => setIsCollapsed(true)}
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-[#ececf1] md:flex"
                aria-label="Collapse sidebar"
              >
                <RiMenuFoldLine size={18} />
              </button>
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto px-2 py-2">
            {conversations.length === 0 ? (
              <div className="mt-8 px-3 text-center">
                <p className="text-sm text-[#8e8ea0]">Your conversations will appear here</p>
              </div>
            ) : (
              <div className="space-y-1">
                {conversations.map((conv) => (
                  <button
                    key={conv._id}
                    onClick={() => {
                      onSelectConversation?.(conv._id);
                      onCloseMobile?.();
                    }}
                    className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all ${
                      activeConversationId === conv._id
                        ? 'bg-[#2f2f2f]'
                        : 'hover:bg-[#2f2f2f]'
                    }`}
                  >
                    <RiMessage3Line
                      size={16}
                      className={`flex-shrink-0 ${
                        activeConversationId === conv._id ? 'text-[#ececf1]' : 'text-[#8e8ea0]'
                      }`}
                    />
                    <div className="flex-1 overflow-hidden">
                      <p className={`truncate text-sm ${
                        activeConversationId === conv._id ? 'font-medium text-[#ececf1]' : 'text-[#c5c5d2]'
                      }`}>
                        {conv.title || "New Chat"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* User Profile & Actions */}
          <div className="border-t border-[#3f3f3f] px-2 py-2">
            {/* User Profile */}
            {userData && (
              <div className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2">
                {userData.avatar ? (
                  <img
                    src={userData.avatar}
                    alt={userData.name}
                    className="h-8 w-8 flex-shrink-0 rounded-sm border border-[#565869]"
                  />
                ) : (
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-sm bg-[#5436da] text-sm font-semibold text-white">
                    {userData.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                )}
                <div className="flex-1 overflow-hidden">
                  <p className="truncate text-sm font-medium text-[#ececf1]">{userData.name}</p>
                  <p className="truncate text-xs text-[#8e8ea0]">{userData.email}</p>
                </div>
              </div>
            )}

            {/* Settings & Logout Buttons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onOpenSettings?.();
                  onCloseMobile?.();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-[#ececf1]"
                aria-label="Settings"
                title="Settings"
              >
                <RiSettings4Line size={18} />
              </button>
              <button
                onClick={() => {
                  setIsLogoutPromptOpen(true);
                  onCloseMobile?.();
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm text-[#8e8ea0] transition-colors hover:bg-[#2f2f2f] hover:text-red-400"
                aria-label="Logout"
                title="Logout"
              >
                <RiLogoutBoxLine size={18} />
              </button>
            </div>
          </div>
        </>
      )}
      {!isCollapsed && (
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize sidebar"
          aria-orientation="vertical"
          aria-valuemin={224}
          aria-valuemax={420}
          aria-valuenow={sidebarWidth}
          title="Drag to resize sidebar"
          onPointerDown={startResizing}
          onPointerMove={resizeSidebar}
          onPointerUp={stopResizing}
          onPointerCancel={stopResizing}
          onKeyDown={handleResizeKeyDown}
          className={`absolute -right-0.5 top-0 z-20 hidden h-full w-1 cursor-col-resize touch-none outline-none transition-colors focus-visible:bg-violet-400 md:block ${
            isResizing ? 'bg-violet-400/70' : 'hover:bg-violet-400/60'
          }`}
        />
      )}
      </aside>

      {isLogoutPromptOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setIsLogoutPromptOpen(false);
            }
          }}
          onKeyDown={handleLogoutDialogKeyDown}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            aria-describedby="logout-dialog-description"
            className="w-full max-w-sm rounded-2xl border border-[#3f3f3f] bg-[#212121] p-6 text-[#ececf1] shadow-2xl shadow-black/50"
          >
            <h2 id="logout-dialog-title" className="text-lg font-semibold">
              Log out?
            </h2>
            <p id="logout-dialog-description" className="mt-2 text-sm leading-relaxed text-[#a0a0ad]">
              Are you sure you want to log out of AgentX?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setIsLogoutPromptOpen(false)}
                className="rounded-lg border border-[#3f3f3f] bg-[#2f2f2f] px-4 py-2 text-sm font-medium text-[#ececf1] transition-colors hover:bg-[#3f3f3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onLogout();
                  setIsLogoutPromptOpen(false);
                }}
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                Log out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SideBar;