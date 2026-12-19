import { motion } from 'framer-motion';
import { ArrowRight, Mic, Sparkles } from 'lucide-react';
import { mockHostSdk } from '../../bridge/mockHostSdk';
import { CAPABILITY_ZONES } from '../../data/presets';
import { useWorkbenchStore } from '../../store/useWorkbenchStore';
import { CapabilityIcon } from '../common/CapabilityIcon';

export function EntryCardView() {
  const draft = useWorkbenchStore((s) => s.draft);
  const simulatorTheme = useWorkbenchStore((s) => s.simulatorTheme);
  const setSimulatorView = useWorkbenchStore((s) => s.setSimulatorView);

  const isDark = simulatorTheme === 'dark';
  const zoneMeta = CAPABILITY_ZONES.find((z) => z.id === draft.zone) ?? CAPABILITY_ZONES[0];

  const handleOpenCapability = () => {
    mockHostSdk.emit('openCapability', {
      id: draft.id,
      name: draft.name || '未命名能力',
      zone: draft.zone,
    });
    setSimulatorView('running');
  };

  return (
    <div className="flex h-full flex-col px-5 pb-6 pt-3">
      {/* 小小世界顶部导航 */}
      <div className="flex items-center justify-between">
        <div>
          <p className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            小小世界 · 发现页
          </p>
          <h2 className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {zoneMeta.name}
          </h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
            isDark
              ? 'bg-white/10 text-slate-200'
              : 'bg-slate-900/5 text-slate-700'
          }`}
        >
          实时预览
        </span>
      </div>

      {/* 主能力入口大卡片 */}
      <motion.div
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.99 }}
        onClick={handleOpenCapability}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenCapability();
          }
        }}
        className={`mt-5 cursor-pointer overflow-hidden rounded-[28px] border p-5 transition-colors ${
          isDark
            ? 'border-white/10 bg-slate-900/90 shadow-xl'
            : 'border-slate-200/80 bg-white shadow-card-hover'
        }`}
      >
        {/* 顶部图标 + 分区标签 */}
        <div className="flex items-start justify-between gap-3">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl text-white shadow-md"
            style={{ backgroundColor: draft.themeColor }}
          >
            <CapabilityIcon icon={draft.icon} className="h-7 w-7" />
          </div>

          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: `${draft.themeColor}1F`,
              color: isDark ? '#F8FAFC' : draft.themeColor,
            }}
          >
            {zoneMeta.name}
          </span>
        </div>

        {/* 能力名称 & 一句话简介 */}
        <div className="mt-4">
          <h3
            className={`text-xl font-bold tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            {draft.name.trim() || '未命名能力'}
          </h3>
          <p
            className={`mt-1.5 text-[13px] leading-relaxed ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {draft.summary.trim() || '在左侧输入一句话简介，这里会实时呈现给小小世界的用户。'}
          </p>
        </div>

        {/* 试试这样唤醒我 */}
        <div
          className={`mt-5 rounded-2xl p-3.5 ${
            isDark ? 'bg-white/5' : 'bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-1.5 text-[11px] font-medium opacity-75">
            <Mic className="h-3.5 w-3.5" style={{ color: draft.themeColor }} aria-hidden="true" />
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
              试试这样唤醒我
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {draft.wakeWords.length > 0 ? (
              draft.wakeWords.slice(0, 4).map((word) => (
                <span
                  key={word}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    isDark
                      ? 'bg-white/10 text-slate-100'
                      : 'bg-white text-slate-700 shadow-sm ring-1 ring-slate-200/70'
                  }`}
                >
                  “{word}”
                </span>
              ))
            ) : (
              <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>
                暂未配置唤醒词
              </span>
            )}
          </div>
        </div>

        {/* 主行动按钮 */}
        <div
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-95"
          style={{ backgroundColor: draft.themeColor }}
        >
          <span>点开立即体验</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </div>
      </motion.div>

      {/* 底部提示卡 */}
      <div
        className={`mt-auto rounded-2xl border p-3.5 ${
          isDark
            ? 'border-white/10 bg-white/5 text-slate-300'
            : 'border-slate-200/70 bg-white/70 text-slate-600'
        }`}
      >
        <div className="flex items-center gap-2 text-xs font-medium">
          <Sparkles className="h-3.5 w-3.5 shrink-0" style={{ color: draft.themeColor }} />
          <span>点击上方卡片即可进入真可玩运行态</span>
        </div>
      </div>
    </div>
  );
}
