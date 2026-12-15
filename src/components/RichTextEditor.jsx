/**
 * 轻量富文本编辑器
 * ---------------------------------------------------------------------------
 * 基于 contentEditable 实现，不引入额外的富文本第三方依赖（避免包体积和样式
 * 冲突，也便于课程设计讲解），提供：
 *   - 标题 / 正文 / 引用 / 代码块 的块级格式
 *   - 加粗、斜体、下划线、删除线
 *   - 有序 / 无序列表、分割线
 *   - 插入链接与图片（使用 Ant Design Modal 输入地址，避免原生 prompt）
 *   - 撤销 / 重做 / 清除格式
 *   - 实时预览（输出前用 DOMPurify 再次清洗）
 *
 * 对外接口：
 *   <RichTextEditor value={html} onChange={(html) => setHtml(html)} />
 *   可通过 ref 调用 focus() / getHtml()。
 *
 * 说明：
 *   - 粘贴统一转为纯文本，防止复制外部网页的冗余样式。
 *   - document.execCommand 虽已被标记为废弃，但主流浏览器仍完整支持，
 *     是课程设计场景下“零依赖”实现富文本最直接的方式。
 */
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { App, Button, Divider, Input, Modal, Select, Tooltip } from 'antd';
import {
  BoldOutlined,
  ClearOutlined,
  EditOutlined,
  EyeOutlined,
  ItalicOutlined,
  LinkOutlined,
  MinusOutlined,
  OrderedListOutlined,
  PictureOutlined,
  RedoOutlined,
  StrikethroughOutlined,
  UnderlineOutlined,
  UndoOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import { countContentWords, estimateReadingTime } from '../utils/format';
import { isRichTextEmpty, sanitizeHtml } from '../utils/sanitize';

/** 块级格式选项 */
const BLOCK_OPTIONS = [
  { value: 'p', label: '正文' },
  { value: 'h2', label: '二级标题' },
  { value: 'h3', label: '三级标题' },
  { value: 'blockquote', label: '引用' },
  { value: 'pre', label: '代码块' },
];

const VALID_BLOCKS = ['h2', 'h3', 'blockquote', 'pre'];

/** 转义 HTML 文本节点，防止拼接 HTML 时产生注入 */
function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[ch]));
}

/**
 * 规范化用户输入的链接/图片地址：
 *   - 支持 http(s) 绝对地址
 *   - 支持以 / 开头的站内路径
 *   - 省略协议时自动补 https://
 *   - 拒绝 javascript: 等危险协议，返回空字符串
 */
function normalizeUrl(raw) {
  const url = String(raw || '').trim();
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return url;
  // 带其他协议（如 javascript:、data:、file:）直接拒绝
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)) return '';
  return `https://${url}`;
}

const RichTextEditor = forwardRef(function RichTextEditor(
  { value = '', onChange, placeholder = '开始写下你的想法…', minHeight = 380 },
  ref,
) {
  const { message } = App.useApp();
  const editorRef = useRef(null);
  const savedRangeRef = useRef(null);
  const selectedTextRef = useRef('');

  const [preview, setPreview] = useState(false);
  const [formats, setFormats] = useState({});
  const [blockType, setBlockType] = useState('p');
  const [dialog, setDialog] = useState({ open: false, type: 'link', url: '', text: '' });

  const plainTextLength = useMemo(() => countContentWords(value), [value]);

  /** 保存编辑器内当前选区，供工具栏按钮和弹窗插入时恢复 */
  const saveSelection = useCallback(() => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !selection || selection.rangeCount === 0) return;
    const range = selection.getRangeAt(0);
    if (editor.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }, []);

  /** 恢复选区；若选区已失效则把光标放到内容末尾 */
  const restoreSelection = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();

    const selection = window.getSelection();
    if (!selection) return;

    let range = savedRangeRef.current;
    if (!range || !editor.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
    }
    selection.removeAllRanges();
    selection.addRange(range);
  }, []);

  /** 将当前编辑器 HTML 通知给父组件 */
  const emitChange = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    saveSelection();
    onChange?.(editor.innerHTML);
  }, [onChange, saveSelection]);

  /** 执行浏览器富文本命令并同步状态 */
  const exec = useCallback((command, commandValue) => {
    if (preview) return;
    restoreSelection();
    document.execCommand(command, false, commandValue);
    emitChange();
  }, [emitChange, preview, restoreSelection]);

  /** 同步工具栏激活状态与当前块级格式 */
  const syncFormats = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || preview || document.activeElement !== editor) return;
    try {
      setFormats({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strikeThrough: document.queryCommandState('strikeThrough'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList'),
        insertOrderedList: document.queryCommandState('insertOrderedList'),
      });
      const currentBlock = String(document.queryCommandValue('formatBlock') || '')
        .toLowerCase()
        .replace(/[<>]/g, '');
      setBlockType(VALID_BLOCKS.includes(currentBlock) ? currentBlock : 'p');
    } catch {
      // 极少数浏览器不支持 queryCommandState，忽略即可，不影响编辑功能
    }
  }, [preview]);

  // 监听选区变化，及时更新工具栏高亮状态
  useEffect(() => {
    document.addEventListener('selectionchange', syncFormats);
    return () => document.removeEventListener('selectionchange', syncFormats);
  }, [syncFormats]);

  // 外部 value 变化（例如编辑页加载已有文章）时同步到 contentEditable
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const next = value || '';
    if (editor.innerHTML !== next) {
      editor.innerHTML = next;
      savedRangeRef.current = null;
    }
  }, [value]);

  // 从预览切回编辑时，把焦点放回编辑器
  useEffect(() => {
    if (!preview) {
      requestAnimationFrame(() => editorRef.current?.focus());
    }
  }, [preview]);

  useImperativeHandle(ref, () => ({
    focus: () => editorRef.current?.focus(),
    getHtml: () => editorRef.current?.innerHTML || '',
  }), []);

  /** 输入时向上同步 HTML */
  const handleInput = () => {
    emitChange();
  };

  /** 粘贴只保留纯文本，避免带入外部网页的样式与脚本 */
  const handlePaste = (event) => {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') || '';
    if (!text) return;
    document.execCommand('insertText', false, text);
    emitChange();
  };

  /** 打开插入链接 / 图片弹窗 */
  const openInsertDialog = (type) => {
    saveSelection();
    const selection = window.getSelection();
    const selectedText = selection && selection.rangeCount > 0
      ? selection.toString().slice(0, 200)
      : '';
    selectedTextRef.current = selectedText;
    setDialog({ open: true, type, url: '', text: type === 'link' ? selectedText : '' });
  };

  /** 确认插入链接或图片 */
  const handleInsert = () => {
    const rawUrl = dialog.url.trim();
    if (!rawUrl) {
      message.warning(dialog.type === 'link' ? '请输入链接地址' : '请输入图片地址');
      return;
    }
    const url = normalizeUrl(rawUrl);
    if (!url) {
      message.warning('请输入 http(s) 开头的地址，或以 / 开头的站内路径');
      return;
    }
    if (dialog.type === 'image' && !/\.(png|jpe?g|gif|webp|svg|avif)(\?.*)?$/i.test(url) && !url.startsWith('/')) {
      message.warning('图片地址看起来不是常见图片格式，请检查后重试');
      return;
    }

    restoreSelection();
    let html = '';
    if (dialog.type === 'link') {
      const text = dialog.text.trim() || selectedTextRef.current || url;
      html = `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>`;
    } else {
      const alt = dialog.text.trim() || '文章配图';
      html = `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" />`;
    }

    document.execCommand('insertHTML', false, html);
    setDialog((prev) => ({ ...prev, open: false }));
    emitChange();
  };

  /** 清除选区格式并恢复为正文段落 */
  const handleClearFormat = () => {
    if (preview) return;
    restoreSelection();
    document.execCommand('removeFormat');
    document.execCommand('formatBlock', false, 'p');
    emitChange();
  };

  const isActive = (key) => formats[key] && 'active';
  const isEmpty = isRichTextEmpty(value);

  return (
    <div className="rich-editor">
      {/* 工具栏 */}
      <div className="rich-toolbar" role="toolbar" aria-label="富文本工具栏">
        <Select
          size="small"
          value={blockType}
          options={BLOCK_OPTIONS}
          className="rich-block-select"
          onChange={(next) => exec('formatBlock', next)}
          aria-label="段落格式"
        />
        <Divider orientation="vertical" />
        <Tooltip title="加粗 (Ctrl+B)">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('bold')}`}
            icon={<BoldOutlined />}
            onClick={() => exec('bold')}
            aria-label="加粗"
          />
        </Tooltip>
        <Tooltip title="斜体 (Ctrl+I)">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('italic')}`}
            icon={<ItalicOutlined />}
            onClick={() => exec('italic')}
            aria-label="斜体"
          />
        </Tooltip>
        <Tooltip title="下划线 (Ctrl+U)">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('underline')}`}
            icon={<UnderlineOutlined />}
            onClick={() => exec('underline')}
            aria-label="下划线"
          />
        </Tooltip>
        <Tooltip title="删除线">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('strikeThrough')}`}
            icon={<StrikethroughOutlined />}
            onClick={() => exec('strikeThrough')}
            aria-label="删除线"
          />
        </Tooltip>
        <Divider orientation="vertical" />
        <Tooltip title="无序列表">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('insertUnorderedList')}`}
            icon={<UnorderedListOutlined />}
            onClick={() => exec('insertUnorderedList')}
            aria-label="无序列表"
          />
        </Tooltip>
        <Tooltip title="有序列表">
          <Button
            type="text"
            size="small"
            className={`editor-tool ${isActive('insertOrderedList')}`}
            icon={<OrderedListOutlined />}
            onClick={() => exec('insertOrderedList')}
            aria-label="有序列表"
          />
        </Tooltip>
        <Divider orientation="vertical" />
        <Tooltip title="插入链接">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<LinkOutlined />}
            onClick={() => openInsertDialog('link')}
            aria-label="插入链接"
          />
        </Tooltip>
        <Tooltip title="插入图片">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<PictureOutlined />}
            onClick={() => openInsertDialog('image')}
            aria-label="插入图片"
          />
        </Tooltip>
        <Tooltip title="插入分割线">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<MinusOutlined />}
            onClick={() => exec('insertHorizontalRule')}
            aria-label="插入分割线"
          />
        </Tooltip>
        <Divider orientation="vertical" />
        <Tooltip title="撤销 (Ctrl+Z)">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<UndoOutlined />}
            onClick={() => exec('undo')}
            aria-label="撤销"
          />
        </Tooltip>
        <Tooltip title="重做 (Ctrl+Y)">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<RedoOutlined />}
            onClick={() => exec('redo')}
            aria-label="重做"
          />
        </Tooltip>
        <Tooltip title="清除格式">
          <Button
            type="text"
            size="small"
            className="editor-tool"
            icon={<ClearOutlined />}
            onClick={handleClearFormat}
            aria-label="清除格式"
          />
        </Tooltip>

        <div className="rich-toolbar-spacer" />
        <Button
          size="small"
          type={preview ? 'primary' : 'default'}
          ghost={preview}
          icon={preview ? <EditOutlined /> : <EyeOutlined />}
          onClick={() => setPreview((prev) => !prev)}
        >
          {preview ? '返回编辑' : '预览'}
        </Button>
      </div>

      {/* 编辑区：始终保持挂载，以便预览切换不丢失内容与撤销栈 */}
      <div
        ref={editorRef}
        className="rich-editor-area prose-editor"
        style={{ minHeight, display: preview ? 'none' : 'block' }}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label="文章正文编辑器"
        data-placeholder={placeholder}
        onInput={handleInput}
        onPaste={handlePaste}
        onKeyUp={syncFormats}
        onMouseUp={syncFormats}
        onBlur={saveSelection}
      />

      {/* 预览区：再次经过 DOMPurify 清洗，和详情页渲染保持一致 */}
      {preview && (
        <div className="rich-preview" style={{ minHeight }}>
          {isEmpty ? (
            <div className="rich-preview-empty">暂无内容，切换回编辑模式开始写作吧。</div>
          ) : (
            <div
              className="prose"
              // 内容在渲染前已通过 DOMPurify 白名单清洗
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(value) }}
            />
          )}
        </div>
      )}

      {/* 底部字数与阅读时长 */}
      <div className="rich-footer">
        <span>{plainTextLength > 0 ? `${plainTextLength} 字 · 预计 ${estimateReadingTime(value)} 分钟读完` : '还没有内容'}</span>
        <span>粘贴内容会自动过滤为纯文本</span>
      </div>

      {/* 插入链接 / 图片弹窗 */}
      <Modal
        title={dialog.type === 'link' ? '插入链接' : '插入图片'}
        open={dialog.open}
        onCancel={() => setDialog((prev) => ({ ...prev, open: false }))}
        onOk={handleInsert}
        okText="插入"
        cancelText="取消"
        width={460}
      >
        <div className="insert-dialog">
          <label className="insert-dialog-label" htmlFor="insert-text-input">
            {dialog.type === 'link' ? '链接文字' : '图片描述（alt）'}
          </label>
          <Input
            id="insert-text-input"
            value={dialog.text}
            placeholder={dialog.type === 'link' ? '未选中文字时显示的文字' : '例如：博客首页截图'}
            maxLength={120}
            showCount
            onChange={(event) => setDialog((prev) => ({ ...prev, text: event.target.value }))}
          />
          <label className="insert-dialog-label" htmlFor="insert-url-input">
            {dialog.type === 'link' ? '链接地址' : '图片地址'}
          </label>
          <Input
            id="insert-url-input"
            value={dialog.url}
            placeholder="https://example.com 或 /avatars/demo.svg"
            onChange={(event) => setDialog((prev) => ({ ...prev, url: event.target.value }))}
            onPressEnter={handleInsert}
          />
          <p className="insert-dialog-hint">
            支持 http(s) 地址与 / 开头的站内路径；链接会自动在新标签页打开。
          </p>
        </div>
      </Modal>
    </div>
  );
});

export default RichTextEditor;
