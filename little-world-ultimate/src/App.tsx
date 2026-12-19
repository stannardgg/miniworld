import { AnimatePresence, motion } from 'framer-motion';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { GentleConfirmModal } from './components/common/GentleConfirmModal';
import { ToastHost } from './components/common/ToastHost';
import { RecipeQuickBar } from './components/creator/RecipeQuickBar';
import { Step1BasicInfo } from './components/creator/Step1BasicInfo';
import { Step2PlayConfig } from './components/creator/Step2PlayConfig';
import { Step3PublishGate } from './components/creator/Step3PublishGate';
import { StepHeader } from './components/creator/StepHeader';
import { AddonToolbar } from './components/simulator/AddonToolbar';
import { PhoneSimulator } from './components/simulator/PhoneSimulator';
import { SdkEventConsole } from './components/simulator/SdkEventConsole';
import { useWorkbenchStore } from './store/useWorkbenchStore';

export default function App() {
  const currentStep = useWorkbenchStore((s) => s.currentStep);

  return (
    <ErrorBoundary scope="global">
      <div className="min-h-screen bg-canvas text-ink">
        <main className="mx-auto flex min-h-screen max-w-[1480px] flex-col lg:flex-row">
          {/* 左侧 55%：傻瓜式 3 步创作与发布前门禁 */}
          <section
            aria-label="能力创作与门禁校验区"
            className="w-full px-5 py-6 sm:px-8 lg:w-[55%] lg:overflow-y-auto lg:px-10 lg:py-8"
          >
            <div className="mx-auto max-w-2xl space-y-5">
              <StepHeader />
              <RecipeQuickBar />

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                >
                  {currentStep === 1 && <Step1BasicInfo />}
                  {currentStep === 2 && <Step2PlayConfig />}
                  {currentStep === 3 && <Step3PublishGate />}
                </motion.div>
              </AnimatePresence>
            </div>
          </section>

          {/* 右侧 45%：375×812 实时手机沙盒 + 四态栏 + SDK 事件监听台 */}
          <aside
            aria-label="手机沙盒实时预览与调试台"
            className="flex w-full flex-col items-center gap-3 border-t border-slate-200/80 bg-slate-100/70 px-5 py-6 lg:sticky lg:top-0 lg:h-dvh lg:w-[45%] lg:overflow-hidden lg:border-l lg:border-t-0 lg:px-6 lg:py-4"
          >
            <div className="flex w-full max-w-[440px] shrink-0 justify-center">
              <AddonToolbar />
            </div>

            <div className="flex min-h-0 w-full flex-1 items-center justify-center">
              <PhoneSimulator />
            </div>

            <div className="w-full max-w-[440px] shrink-0">
              <SdkEventConsole />
            </div>
          </aside>
        </main>

        {/* 全局非原生反馈系统（严禁使用 window.alert / window.confirm） */}
        <GentleConfirmModal />
        <ToastHost />
      </div>
    </ErrorBoundary>
  );
}
