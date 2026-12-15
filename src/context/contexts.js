/**
 * 全局 Context 对象集中定义
 * ---------------------------------------------------------------------------
 * 把 createContext 单独放在这里，Provider 组件文件只导出组件，
 * 既避免 Fast Refresh 失效，也让“数据对象”和“状态逻辑”职责分离。
 *
 * 页面组件不要直接引用这些对象，应通过 hooks/useAuth、usePosts、useTheme 消费。
 */
import { createContext } from 'react';

/** 主题上下文：{ mode, isDark, setMode, toggleTheme } */
export const ThemeContext = createContext(null);

/** 登录上下文：当前用户、用户列表与认证相关方法 */
export const AuthContext = createContext(null);

/** 文章上下文：文章列表与增删改方法 */
export const PostContext = createContext(null);
