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

const ModuleIcon: React.FC<{ icon: string }> = ({ icon }) => {
  const iconClasses = `w-8 h-8 text-white`;
  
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

const StatusIndicator: React.FC<{ status: Module['status'] }> = ({ status }) => {
  switch (status) {
    case 'available':
      return (
        <div className="flex items-center bg-white/20 backdrop-blur-sm rounded-full px-3 py-1">
          <span className="flex w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse"></span>
          <span className="text-xs text-white font-medium">可用</span>
        </div>
      );
    case 'unavailable':
      return (
        <div className="flex items-center bg-gray-500/60 backdrop-blur-sm rounded-full px-3 py-1">
          <span className="flex w-2 h-2 bg-gray-200 rounded-full mr-2"></span>
          <span className="text-xs text-white font-medium">维护中</span>
        </div>
      );
    case 'loading':
      return (
        <div className="flex items-center bg-white/20 backdrop-blur-sm rounded-full px-3 py-1">
          <div className="animate-spin rounded-full h-3 w-3 border-2 border-white/60 border-t-white mr-2"></div>
          <span className="text-xs text-white font-medium">加载中</span>
        </div>
      );
    default:
      return null;
  }
};

const ModuleCard: React.FC<{
  module: Module;
  onClick: (path: string) => void;
  disabled: boolean;
}> = ({ module, onClick, disabled }) => {
  const isUnavailable = module.status === 'unavailable'
  return (
    <div
      className={`
        relative group rounded-2xl overflow-hidden transition-all duration-500 ease-out
        ${isUnavailable ? 'bg-gray-400 cursor-not-allowed' : disabled ? 'opacity-70 cursor-not-allowed grayscale-[30%]' : 'hover:shadow-2xl hover:-translate-y-2 cursor-pointer'}
        flex flex-col h-full min-h-[260px] sm:min-h-[300px]
      `}
      onClick={() => !disabled && onClick(module.path)}
      style={{
        background: isUnavailable ? undefined : module.gradient
      }}
    >
      {/* 装饰性背景图案 */}
      <div className="absolute top-0 right-0 w-32 h-32 opacity-10">
        <svg viewBox="0 0 100 100" fill="white">
          <circle cx="80" cy="20" r="40" />
          <circle cx="20" cy="80" r="30" />
        </svg>
      </div>

      <div className="relative p-6 pb-4">
        <div className="flex justify-between items-start">
          <div className="bg-white/20 backdrop-blur-sm rounded-2xl w-16 h-16 flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300">
            <ModuleIcon icon={module.icon} />
          </div>
          <StatusIndicator status={module.status} />
        </div>
      </div>

      <div className="relative px-6 pb-4 flex-grow">
        <h3 className="text-xl sm:text-2xl font-bold text-white mb-3 drop-shadow-lg">{module.title}</h3>
        <p className="text-white/90 text-sm sm:text-base mb-4 line-clamp-2 drop-shadow">{module.description}</p>
      </div>

      <div className="relative px-6 pt-2 pb-6 mt-auto">
        <button
          className={`
            w-full py-3 px-4 rounded-xl font-semibold transition-all duration-300 flex items-center justify-center text-sm sm:text-base
            ${module.status === 'available'
              ? 'bg-white text-gray-800 hover:bg-white/90 shadow-lg hover:shadow-xl'
              : module.status === 'unavailable'
                ? 'bg-white/30 text-white/70 cursor-not-allowed'
                : 'bg-white/20 text-white cursor-not-allowed'}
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
              <span>立即使用</span>
              <svg className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </>
          ) : module.status === 'unavailable' ? (
            <span>暂不可用</span>
          ) : (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2"></div>
              <span>加载中</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

const CategoryTabs: React.FC<{
  categories: Category[];
  activeCategory: string;
  onCategoryChange: (categoryId: string) => void;
}> = ({ categories, activeCategory, onCategoryChange }) => {
  return (
    <div className="flex flex-wrap gap-3 mb-8">
      {categories.map((category, index) => {
        const isActive = activeCategory === category.id;
        const isSystem = ['data', 'document', 'system'].includes(category.id);
        const isAll = category.id === 'all';

        // 为不同类型设置不同的颜色
        const getActiveGradient = () => {
          if (isAll) return 'from-blue-500 to-indigo-600';
          if (category.id === 'data') return 'from-emerald-500 to-teal-600';
          if (category.id === 'document') return 'from-purple-500 to-pink-600';
          if (category.id === 'system') return 'from-orange-500 to-red-600';
          return 'from-blue-600 to-violet-600';
        };

        return (
          <button
            key={category.id}
            onClick={() => onCategoryChange(category.id)}
            className={`
              relative px-5 py-2.5 rounded-xl font-medium transition-all duration-300 flex items-center gap-2 group
              ${isActive
                ? `bg-gradient-to-r ${getActiveGradient()} text-white shadow-lg shadow-blue-500/30 transform scale-105`
                : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200 hover:border-blue-300 hover:shadow-md'}
            `}
          >
            {category.icon === 'grid' && (
              <svg className={`w-4 h-4 transition-transform ${isActive ? 'rotate-90' : 'group-hover:rotate-45'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            )}
            {category.icon === 'sparkles' && (
              <svg className={`w-4 h-4 transition-transform ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            )}
            {category.icon === 'chart' && (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            )}
            {category.icon === 'document' && (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            )}
            {category.icon === 'settings' && (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            )}
            <span className="text-sm font-medium">{category.name}</span>
          </button>
        );
      })}
    </div>
  );
};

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
      if (accessibleAssistants.length > 0) {
        try {
          const allSecondary: SecondaryAssistant[] = [];
          // 清除缓存并强制刷新数据
          assistantService.clearCache();
          for (const primary of accessibleAssistants) {
            const response = await assistantService.getSecondaryAssistants(primary.id, true); // 强制刷新缓存
            allSecondary.push(...(response || []));
          }
          setAllSecondaryAssistants(allSecondary);
        } catch (error) {
          console.error('获取所有二级助手失败:', error);
          setAllSecondaryAssistants([]);
        }
      }
    };

    fetchAllSecondaryAssistants();
  }, [accessibleAssistants]);

  useEffect(() => {
    const defaultCategories: Category[] = [
      {
        id: 'all',
        name: '全部',
        icon: 'grid'
      }
    ];

    // 直接使用 accessibleAssistants 生成一级标签，不依赖 allSecondaryAssistants
    const primaryCategories: Category[] = accessibleAssistants.map((assistant: PrimaryAssistant) => ({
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
  }, [accessibleAssistants, isAdmin]);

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

    // 渐变色方案 - 使用更鲜艳、对比度更高的颜色
    const gradients = [
      'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',  // 紫色
      'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',  // 粉红
      'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',  // 蓝青
      'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',  // 青绿
      'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',  // 橙黄
      'linear-gradient(135deg, #30cfd0 0%, #330867 100%)',  // 深蓝紫
      'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',  // 浅粉
      'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',  // 粉橙
    ];

    const systemModules: Module[] = [
      {
        id: 'data-analysis',
        title: '数据分析',
        description: '查看和分析系统数据，包括热力图、关键词统计等',
        icon: 'chart',
        status: 'available',
        color: 'bg-green-500',
        gradient: gradients[0],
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
        gradient: gradients[1],
        path: '/admin',
        category: 'system'
      }
    ];

    if (activeCategory === 'all') {
      let gradientIndex = 0;
      accessibleAssistants.forEach((primary: PrimaryAssistant) => {
        const primaryModules = allSecondaryAssistants
          .filter((sec: SecondaryAssistant) => sec.primary_assistant_id === primary.id)
          .map((sec: SecondaryAssistant) => ({
            id: sec.id,
            title: sec.name,
            description: sec.description || '暂无描述',
            icon: 'chat',
            status: sec.sync_status === 'failed' ? 'unavailable' : 'available' as Module['status'],
            color: 'bg-blue-500',
            gradient: sec.mode === 'embed' ? gradients[4] : gradients[0], // 嵌入模式：蓝青色，聊天模式：蓝紫色
            path: `/assistant/${sec.id}`,
            category: primary.id
          }));
        allModules.push(...primaryModules);
        gradientIndex++;
      });
      if (isAdmin) {
        allModules.push(...systemModules);
      }
    } else if (['data', 'document', 'system'].includes(activeCategory)) {
      const categoryModules = systemModules.filter(m => m.category === activeCategory);
      allModules.push(...categoryModules);
    } else {
      let gradientIndex = 0;
      const categoryModules = secondaryAssistants
        .filter((sec: SecondaryAssistant) => sec.primary_assistant_id === activeCategory)
        .map((sec: SecondaryAssistant) => ({
          id: sec.id,
          title: sec.name,
          description: sec.description || '暂无描述',
          icon: 'chat',
          status: sec.sync_status === 'failed' ? 'unavailable' : 'available' as Module['status'],
          color: 'bg-blue-500',
          gradient: sec.mode === 'embed' ? gradients[4] : gradients[0], // 嵌入模式：蓝青色，聊天模式：蓝紫色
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
    <div className="flex flex-col min-h-screen bg-gradient-to-br from-slate-30 via-blue-30 to-indigo-30">
      {/* 头部区域 */}
      <div className="bg-white/80 backdrop-blur-md shadow-sm z-10 border-b border-gray-100">
        <div className="w-full px-4 py-2 md:py-3 flex items-center justify-between gap-6">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-br from-blue-500 to-indigo-600 p-2.5 rounded-xl shadow-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">
                  我的工作台
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  欢迎回来，请选择要使用的功能模块
                </p>
              </div>
            </div>
          </div>

          <div className="flex md:ml-4">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400 group-focus-within:text-blue-600 transition-colors duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                type="text"
                className="focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:shadow-md block w-48 sm:w-64 pl-10 pr-10 py-2.5 text-sm border border-gray-300 rounded-xl bg-white shadow-sm hover:shadow hover:border-gray-400 focus:bg-white transition-all duration-200 placeholder:text-gray-400"
                placeholder="搜索模块..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && setSearchTerm(e.target.value)}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-1 rounded-full transition-all duration-200"
                  aria-label="清除搜索"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-0">
        <div className="w-full max-w-7xl mx-auto px-4 py-4">
          <CategoryTabs
            categories={categories}
            activeCategory={activeCategory}
            onCategoryChange={handleCategoryChange}
          />

          {activeCategory !== 'all' && (
            <div className="mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-1.5 rounded-full text-sm font-medium">
                  {categories.find(c => c.id === activeCategory)?.name}
                </div>
                <span className="text-sm text-gray-500">
                  共 <span className="font-semibold text-gray-700">{filteredModules.length}</span> 个模块
                </span>
              </div>
            </div>
          )}

          {filteredModules.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 pb-4">
              {filteredModules.map((module) => (
                <ModuleCard
                  key={module.id}
                  module={module}
                  onClick={handleModuleClick}
                  disabled={module.status !== 'available'}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-20">
              <div className="bg-gradient-to-br from-gray-100 to-gray-200 rounded-full p-6 mb-6">
                <svg className="w-16 h-16 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-2xl font-semibold text-gray-700 mb-2">未找到匹配模块</h3>
              <p className="text-gray-500 mb-6">
                {searchTerm ? `没有找到与"${searchTerm}"相关的功能模块` : '该分类下暂无可用模块'}
              </p>
              <button
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-xl hover:from-blue-600 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl flex items-center gap-2"
                onClick={() => {
                  setSearchTerm('');
                  setActiveCategory('all');
                }}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                {searchTerm ? '清除搜索' : '查看全部模块'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NewDashboardPage;
