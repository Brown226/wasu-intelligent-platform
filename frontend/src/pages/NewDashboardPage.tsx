import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePermission } from '../contexts/PermissionContext';
import { useAuth } from '../contexts/AuthContext';
import assistantService from '../services/assistantService';
import { PrimaryAssistant, SecondaryAssistant } from '../types';

interface Module {
  id: string;
  title: string;
  description: string;
  icon: string;
  status: 'available' | 'unavailable' | 'loading';
  color: string;
  gradient: string;
  path: string;
  category: string;
}

interface Category {
  id: string;
  name: string;
  icon: string;
  color?: string;
}

const ModuleIcon: React.FC<{ icon: string; className?: string }> = ({ icon, className }) => {
  const iconClasses = `w-8 h-8 ${className || 'text-white'}`;
  
  switch (icon) {
    case 'chat':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      );
    case 'chart':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      );
    case 'document':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'book':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      );
    case 'report':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case 'settings':
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    default:
      return (
        <svg className={iconClasses} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
        </svg>
      );
  }
};

const StatusIndicator: React.FC<{ status: Module['status'] }> = React.memo(({ status }) => {
  switch (status) {
    case 'available':
      return (
        <div className="flex items-center bg-green-500/90 backdrop-blur-sm rounded-lg px-2 py-1 shadow-sm">
          <span className="flex w-1.5 h-1.5 bg-white rounded-full mr-1.5 animate-pulse"></span>
          <span className="text-xs text-white font-bold">可用</span>
        </div>
      );
    case 'unavailable':
      return (
        <div className="flex items-center bg-slate-500/90 backdrop-blur-sm rounded-lg px-2 py-1 shadow-sm">
          <span className="flex w-1.5 h-1.5 bg-white/60 rounded-full mr-1.5"></span>
          <span className="text-xs text-white font-bold">维护</span>
        </div>
      );
    case 'loading':
      return (
        <div className="flex items-center bg-indigo-500/90 backdrop-blur-sm rounded-lg px-2 py-1 shadow-sm">
          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white/40 border-t-white mr-1.5"></div>
          <span className="text-xs text-white font-bold">加载</span>
        </div>
      );
    default:
      return null;
  }
});

StatusIndicator.displayName = 'StatusIndicator';

const ModuleCard: React.FC<{
  module: Module;
  onClick: (path: string) => void;
  disabled: boolean;
}> = React.memo(({ module, onClick, disabled }) => {
  const isUnavailable = module.status === 'unavailable'
  return (
    <div
      className={`
        relative group rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-300
        ${isUnavailable 
          ? 'bg-slate-100 cursor-not-allowed border border-slate-200' 
          : disabled 
            ? 'opacity-60 cursor-not-allowed' 
            : 'hover:shadow-xl hover:-translate-y-1 cursor-pointer border border-slate-200'}
        flex flex-col h-full min-h-[260px] sm:min-h-[280px] bg-white
      `}
      onClick={() => !disabled && onClick(module.path)}
    >
      {/* 简洁的渐变顶部 */}
      <div 
        className="h-28 sm:h-32 relative overflow-hidden"
        style={{
          background: isUnavailable ? undefined : module.gradient,
        }}
      >
        {/* 微妙的装饰图案 */}
        {!isUnavailable && (
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 w-20 h-20 sm:w-24 sm:h-24 border-2 border-white rounded-full"></div>
            <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 w-14 h-14 sm:w-16 sm:h-16 border-2 border-white rounded-full"></div>
          </div>
        )}
        
        {/* 图标区域 */}
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4">
          <div className={`
            rounded-lg sm:rounded-xl w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shadow-md
            ${isUnavailable 
              ? 'bg-slate-200' 
              : 'bg-white/20 backdrop-blur-sm'}
          `}>
            <ModuleIcon icon={module.icon} className={`w-6 h-6 sm:w-7 sm:h-7 ${isUnavailable ? 'text-slate-400' : 'text-white'}`} />
          </div>
        </div>
        
        {/* 状态指示器 */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4">
          <StatusIndicator status={module.status} />
        </div>
      </div>
      
      {/* 内容区域 */}
      <div className="flex-grow p-3 sm:p-5 flex flex-col">
        <h3 className={`
          text-base sm:text-lg font-bold mb-2 tracking-tight
          ${isUnavailable ? 'text-slate-500' : 'text-slate-900'}
        `}>
          {module.title}
        </h3>
        <p className={`
          text-xs sm:text-sm leading-relaxed line-clamp-2 flex-grow
          ${isUnavailable ? 'text-slate-400' : 'text-slate-600'}
        `}>
          {module.description}
        </p>
        
        {/* 底部按钮 */}
        <div className="mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-slate-100">
          <button
            className={`
              w-full py-2 sm:py-2.5 px-3 sm:px-4 rounded-lg sm:rounded-lg font-bold transition-all duration-200 flex items-center justify-center text-xs sm:text-sm
              ${module.status === 'available'
                ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-md hover:shadow-lg active:scale-95'
                : module.status === 'unavailable'
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  : 'bg-indigo-400 text-white/80 cursor-not-allowed'}
            `}
            disabled={module.status !== 'available'}
            onClick={(e) => {
              e.stopPropagation();
              if (!disabled) {
                onClick(module.path);
              }
            }}
          >
            {module.status === 'available' ? (
              <>
                <span className="mr-1.5 sm:mr-2">进入</span>
                <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                </svg>
              </>
            ) : module.status === 'unavailable' ? (
              <span>暂时关闭</span>
            ) : (
              <>
                <div className="animate-spin rounded-full h-3 w-3 sm:h-4 sm:w-4 border-2 border-white/30 border-t-white mr-1.5 sm:mr-2"></div>
                <span>准备中...</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
});

ModuleCard.displayName = 'ModuleCard';

const CategoryTabs: React.FC<{
  categories: Category[];
  activeCategory: string;
  onCategoryChange: (categoryId: string) => void;
}> = React.memo(({ categories, activeCategory, onCategoryChange }) => {
  return (
    <div className="relative w-full group">
      {/* 左右渐变遮罩 */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-slate-50 to-transparent z-10 pointer-events-none rounded-l-xl"></div>
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-slate-50 to-transparent z-10 pointer-events-none rounded-r-xl"></div>
      
      <div className="flex overflow-x-auto pb-1 -mb-1 px-1 py-1 bg-white/80 backdrop-blur-sm rounded-xl border border-slate-200 shadow-sm custom-scrollbar scroll-smooth">
        <div className="flex gap-2 flex-nowrap min-w-full">
          {categories.map((category) => {
            const isActive = activeCategory === category.id;
            
            const getActiveGradient = () => {
              if (category.id === 'all') return 'linear-gradient(135deg, #6366f1 0%, #2563eb 100%)';
              if (category.id === 'data') return 'linear-gradient(135deg, #34d399 0%, #0d9488 100%)';
              if (category.id === 'document') return 'linear-gradient(135deg, #f472b6 0%, #e11d48 100%)';
              if (category.id === 'system') return 'linear-gradient(135deg, #fbbf24 0%, #ea580c 100%)';
              return 'linear-gradient(135deg, #8b5cf6 0%, #4f46e5 100%)';
            };

            return (
              <button
                key={category.id}
                onClick={() => onCategoryChange(category.id)}
                className={`
                  relative px-4 py-2 rounded-xl font-bold transition-all duration-200 flex items-center gap-2 flex-shrink-0 group/btn overflow-hidden
                  ${isActive
                    ? `text-white shadow-md scale-100 z-10`
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}
                `}
              >
                {/* 激活态背景渐变 */}
                {isActive && (
                  <div className={`absolute inset-0 transition-opacity duration-300`} style={{ background: getActiveGradient() }}></div>
                )}
                
                <div className="relative flex items-center gap-1.5">
                  {category.icon === 'grid' && (
                    <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${isActive ? 'rotate-90' : 'group-hover/btn:rotate-45'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                  )}
                  {category.icon === 'sparkles' && (
                    <svg className={`w-3.5 h-3.5 transition-transform duration-200 ${isActive ? 'scale-110' : 'group-hover/btn:scale-110'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                    </svg>
                  )}
                  {category.icon === 'chart' && (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  )}
                  {category.icon === 'document' && (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  )}
                  {category.icon === 'settings' && (
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  )}
                  <span className="text-xs font-bold tracking-wide whitespace-nowrap">{category.name}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
});

CategoryTabs.displayName = 'CategoryTabs';

const NewDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { accessibleAssistants, loading: permissionLoading, refresh } = usePermission();
  const isAdmin = user?.role === 'admin';
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [modules, setModules] = useState<Module[]>([]);
  const [filteredModules, setFilteredModules] = useState<Module[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [secondaryAssistants, setSecondaryAssistants] = useState<SecondaryAssistant[]>([]);
  const [allSecondaryAssistants, setAllSecondaryAssistants] = useState<SecondaryAssistant[]>([]);
  const [selectedPrimaryId, setSelectedPrimaryId] = useState<string | null>(null);

  const isLoading = loading || permissionLoading;

  useEffect(() => {
    if (!permissionLoading) {
      setLoading(false);
    }
  }, [permissionLoading]);

  useEffect(() => {
    const fetchAllSecondaryAssistants = async () => {
      // 确保权限加载完成且有可访问的助手
      if (!permissionLoading && accessibleAssistants.length > 0) {
        try {
          // 优化：一次性获取所有二级助手，优先使用缓存
          const allSecondary = await assistantService.getSecondaryAssistants();
          setAllSecondaryAssistants(allSecondary);
          
          // 后台静默刷新：不阻塞 UI，保持数据新鲜
          // 如果缓存有效，则在后台刷新；如果缓存无效，上面已经获取了最新数据
          const isCacheValid = assistantService.isCacheValid();
          if (isCacheValid) {
            assistantService.getSecondaryAssistants(undefined, true)
              .then(freshData => {
                setAllSecondaryAssistants(freshData);
              })
              .catch(console.error);
          }
        } catch (error) {
          console.error('获取所有二级助手失败:', error);
          setAllSecondaryAssistants([]);
        }
      }
    };
    
    fetchAllSecondaryAssistants();
  }, [accessibleAssistants, permissionLoading]);

  // 监听权限数据刷新事件（登录成功或增删助手后触发）
  useEffect(() => {
    const handlePermissionRefreshed = () => {
      // 刷新权限数据
      refresh();
    };
    window.addEventListener('permission:refreshed', handlePermissionRefreshed);
    return () => window.removeEventListener('permission:refreshed', handlePermissionRefreshed);
  }, [refresh]);

  useEffect(() => {
    const defaultCategories: Category[] = [
      {
        id: 'all',
        name: '全部',
        icon: 'grid'
      }
    ];

    // 优化：只显示有子智能体的分类
    const primaryCategories: Category[] = accessibleAssistants
      .filter((assistant: PrimaryAssistant) => {
        // 检查该一级助手是否有二级助手
        const hasSecondary = allSecondaryAssistants.some(
          (sec: SecondaryAssistant) => sec.primary_assistant_id === assistant.id
        );
        return hasSecondary;
      })
      .map((assistant: PrimaryAssistant) => ({
        id: assistant.id,
        name: assistant.name,
        icon: 'sparkles'
      }));

    const systemCategories: Category[] = isAdmin ? [
      {
        id: 'data',
        name: '数据分析',
        icon: 'chart'
      },
      {
        id: 'document',
        name: '文档管理',
        icon: 'document'
      },
      {
        id: 'system',
        name: '系统管理',
        icon: 'settings'
      }
    ] : [];

    setCategories([...defaultCategories, ...primaryCategories, ...systemCategories]);
  }, [accessibleAssistants, allSecondaryAssistants, isAdmin]);

  // 优化：从已加载的 allSecondaryAssistants 中过滤，避免重复 API 请求
  useEffect(() => {
    if (selectedPrimaryId && !['data', 'document', 'system'].includes(selectedPrimaryId)) {
      const filtered = allSecondaryAssistants.filter(
        (sec) => sec.primary_assistant_id === selectedPrimaryId
      );
      setSecondaryAssistants(filtered);
    } else {
      setSecondaryAssistants([]);
    }
  }, [selectedPrimaryId, allSecondaryAssistants]);

  useEffect(() => {
    const allModules: Module[] = [];

  // 优化后的渐变色方案 - 统一且专业的配色
  const gradients = [
    'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)', // 靛蓝 -> 紫色 (主色调)
    'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', // 蓝色系
    'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)', // 青色系
    'linear-gradient(135deg, #10b981 0%, #059669 100%)', // 绿色系
    'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', // 琥珀色系
    'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', // 红色系
    'linear-gradient(135deg, #ec4899 0%, #db2777 100%)', // 粉色系
    'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)', // 紫色系
  ];

  const systemModules: Module[] = [
    {
      id: 'data-analysis',
      title: '数据分析',
      description: '查看和分析系统数据，包括热力图、关键词统计等',
      icon: 'chart',
      status: 'available',
      color: 'bg-green-500',
      gradient: gradients[2], // 绿色系
      path: '/admin/analysis',
      category: 'data'
    },
    {
      id: 'settings',
      title: '系统设置',
      description: '管理系统配置、用户权限和功能模块设置',
      icon: 'settings',
      status: 'available',
      color: 'bg-indigo-500',
      gradient: gradients[0], // 靛蓝色系
      path: '/admin',
      category: 'system'
    }
  ];

  if (activeCategory === 'all') {
    accessibleAssistants.forEach((primary: PrimaryAssistant, index: number) => {
      const primaryModules = allSecondaryAssistants
        .filter((sec: SecondaryAssistant) => sec.primary_assistant_id === primary.id)
        .map((sec: SecondaryAssistant, secIndex: number) => {
          // 根据索引分配不同的渐变色，增加多样性
          const gIndex = (index + secIndex) % gradients.length;
          return {
            id: sec.id,
            title: sec.name,
            description: sec.description || '暂无描述',
            icon: 'chat',
            status: sec.sync_status === 'failed' ? 'unavailable' : 'available' as Module['status'],
            color: 'bg-blue-500',
            gradient: sec.mode === 'embed' ? gradients[(gIndex + 1) % gradients.length] : gradients[gIndex],
            path: `/assistant/${sec.id}`,
            category: primary.id
          };
        });
      allModules.push(...primaryModules);
    });
    if (isAdmin) {
      allModules.push(...systemModules);
    }
  } else if (['data', 'document', 'system'].includes(activeCategory)) {
    const categoryModules = systemModules.filter(m => m.category === activeCategory);
    allModules.push(...categoryModules);
  } else {
    const categoryModules = secondaryAssistants
      .filter((sec: SecondaryAssistant) => sec.primary_assistant_id === activeCategory)
      .map((sec: SecondaryAssistant, index: number) => ({
        id: sec.id,
        title: sec.name,
        description: sec.description || '暂无描述',
        icon: 'chat',
        status: sec.sync_status === 'failed' ? 'unavailable' : 'available' as Module['status'],
        color: 'bg-blue-500',
        gradient: gradients[index % gradients.length],
        path: `/assistant/${sec.id}`,
        category: activeCategory
      }));
    allModules.push(...categoryModules);
  }

    setModules(allModules);
  }, [activeCategory, secondaryAssistants, allSecondaryAssistants, accessibleAssistants, isAdmin]);

  useEffect(() => {
    let filtered = modules;
    
    if (searchTerm.trim() !== '') {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        module => 
          module.title.toLowerCase().includes(term) || 
          module.description.toLowerCase().includes(term)
      );
    }
    
    setFilteredModules(filtered);
  }, [searchTerm, modules]);

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
    if (categoryId !== 'all' && !['data', 'document', 'system'].includes(categoryId)) {
      setSelectedPrimaryId(categoryId);
    } else {
      setSelectedPrimaryId(null);
    }
  };

  const handleModuleClick = (path: string) => {
    const clickedModule = modules.find(m => m.path === path);
    if (clickedModule) {
      const updatedModules = modules.map(module =>
        module.path === path ? {...module, status: 'loading' as Module['status']} : module
      );
      setFilteredModules(updatedModules);
      
      setTimeout(() => {
        navigate(path);
      }, 800);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-64px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-slate-50 overflow-hidden flex flex-col font-sans selection:bg-indigo-500/20">
      {/* 简化的背景装饰层 - 性能优化 */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-5%] left-[-5%] w-[30%] h-[30%] bg-indigo-200/20 blur-[80px] rounded-full"></div>
        <div className="absolute bottom-[-5%] right-[-5%] w-[30%] h-[30%] bg-blue-200/20 blur-[80px] rounded-full"></div>
      </div>

      <div className="relative flex-1 flex flex-col min-h-0">
        {/* 顶部导航与搜索区 - 优化垂直空间 */}
        <header className="flex-shrink-0 px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
          <div className="max-w-[1680px] mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-6 sm:w-8 h-0.5 bg-indigo-500 rounded-full"></div>
                  <span className="text-indigo-500 font-bold tracking-wider text-[10px] sm:text-xs uppercase">Smart Platform</span>
                </div>
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 tracking-tight">
                  工作台 <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-blue-600">Dashboard</span>
                </h1>
                <p className="text-slate-500 text-xs sm:text-sm max-w-2xl font-medium">
                  欢迎回来，{user?.username || '用户'}
                </p>
              </div>

              {/* 搜索框 - 简洁设计 */}
              <div className="relative w-full sm:w-80 group">
                <div className="relative flex items-center bg-white border border-slate-200 rounded-xl p-1 transition-all duration-200 group-focus-within:border-indigo-500 group-focus-within:ring-4 group-focus-within:ring-indigo-500/20 group-focus-within:shadow-md">
                  <div className="pl-2 sm:pl-3 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  <input
                    type="text"
                    placeholder="搜索功能或助手... (Ctrl+K)"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-transparent border-none focus:ring-0 text-slate-900 placeholder-slate-400 py-2 px-2 sm:px-3 text-xs sm:text-sm font-medium"
                  />
                  {searchTerm && (
                    <button 
                      onClick={() => setSearchTerm('')}
                      className="p-1 sm:p-1.5 mr-1 text-slate-400 hover:text-slate-600 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 分类标签区 */}
            <div className="mt-4 sm:mt-6">
              <CategoryTabs
                categories={categories}
                activeCategory={activeCategory}
                onCategoryChange={handleCategoryChange}
              />
            </div>
          </div>
        </header>

        {/* 内容滚动区 */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-6 pb-6 sm:pb-8 custom-scrollbar">
          <div className="max-w-[1680px] mx-auto">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 sm:py-20 space-y-3 sm:space-y-4">
                <div className="relative w-12 h-12 sm:w-16 sm:h-16">
                  <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-indigo-500 rounded-full border-t-transparent animate-spin"></div>
                </div>
                <p className="text-slate-500 font-medium text-xs sm:text-sm animate-pulse">正在加载您的智能工作台...</p>
              </div>
            ) : allSecondaryAssistants.length === 0 && accessibleAssistants.length > 0 ? (
              // 数据加载中，显示骨架屏
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6">
                {Array.from({ length: Math.min(6, accessibleAssistants.length * 2) }).map((_, i) => (
                  <div key={i} className="bg-white rounded-xl sm:rounded-2xl overflow-hidden border border-slate-200">
                    <div className="h-28 sm:h-32 bg-gradient-to-br from-slate-100 to-slate-200 animate-pulse"></div>
                    <div className="p-3 sm:p-5 space-y-3">
                      <div className="h-5 bg-slate-200 rounded w-3/4 animate-pulse"></div>
                      <div className="space-y-2">
                        <div className="h-4 bg-slate-200 rounded w-full animate-pulse"></div>
                        <div className="h-4 bg-slate-200 rounded w-2/3 animate-pulse"></div>
                      </div>
                      <div className="h-9 bg-slate-200 rounded animate-pulse"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredModules.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {filteredModules.map((module) => (
                  <ModuleCard
                    key={module.id}
                    module={module}
                    onClick={handleModuleClick}
                    disabled={module.status === 'loading'}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 sm:py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-slate-100 rounded-full flex items-center justify-center mb-3 sm:mb-4 text-slate-400">
                  <svg className="w-8 h-8 sm:w-10 sm:h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 9.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 mb-2 text-center px-4">未找到匹配的内容</h3>
                <p className="text-slate-500 text-xs sm:text-sm text-center px-4">尝试更换搜索关键词或选择其他分类</p>
                <button 
                  onClick={() => {setSearchTerm(''); setActiveCategory('all');}}
                  className="mt-4 sm:mt-6 px-4 sm:px-6 py-2 sm:py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all active:scale-95 shadow-md shadow-indigo-600/20 text-xs sm:text-sm"
                >
                  重置筛选
                </button>
              </div>
            )}
          </div>
        </main>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
          height: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(148, 163, 184, 0.4);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(148, 163, 184, 0.6);
        }
      `}</style>
    </div>
  );
};

export default NewDashboardPage;
