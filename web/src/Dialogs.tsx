import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

type Ask = { title: string; body?: string; ok: string; danger?: boolean; input?: { label: string; value: string } }
type UiApi = {
  confirm: (o: Omit<Ask, 'input'>) => Promise<boolean>
  prompt: (o: Ask & { input: { label: string; value: string } }) => Promise<string | null>
  toast: (message: string, action?: { label: string; run: () => void }) => void
}

type ToastItem = { id: number; msg: string; action?: { label: string; run: () => void } }
const ToastsCtx = createContext<{ toasts: ToastItem[]; dismiss: (id: number) => void }>({ toasts: [], dismiss: () => {} })

// Hộp thoại modal nằm trên cùng màn hình và che mọi thứ khác, nên mỗi bảng tự mang một bản danh sách thông báo.
function ToastList({ inDialog = false }: { inDialog?: boolean }) {
  const { toasts, dismiss } = useContext(ToastsCtx)
  if (inDialog && toasts.length === 0) return null
  return (
    <div className={'toasts' + (inDialog ? ' in-dlg' : '')} role="status" aria-live="polite">
      {toasts.map((t) => (
        <p key={t.id} className="toast">
          {t.msg}
          {t.action && <button className="link" onClick={() => { t.action!.run(); dismiss(t.id) }}>{t.action.label}</button>}
        </p>
      ))}
    </div>
  )
}

const Ui = createContext<UiApi>(null!)
export const useUi = () => useContext(Ui)

type Variant = 'sheet' | 'modal' | 'full'

// Hộp thoại gốc của trình duyệt: có sẵn bẫy focus, nút Esc, và trả focus về chỗ cũ.
export function Sheet({ open, onClose, title, variant = 'sheet', children }: { open: boolean; onClose: () => void; title: string; variant?: Variant; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])
  return (
    <dialog ref={ref} className={variant} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      {open && children}
      {open && <ToastList inDialog />}
    </dialog>
  )
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<{ o: Ask; res: (v: boolean | string | null) => void } | null>(null)
  const [value, setValue] = useState('')
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const confirm = useCallback((o: Omit<Ask, 'input'>) => new Promise<boolean>((res) => setAsk({ o, res: res as (v: boolean | string | null) => void })), [])
  const prompt = useCallback((o: Ask & { input: { label: string; value: string } }) => {
    setValue(o.input.value)
    return new Promise<string | null>((res) => setAsk({ o, res: res as (v: boolean | string | null) => void }))
  }, [])
  const toast = useCallback((msg: string, action?: { label: string; run: () => void }) => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, msg, action }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), action ? 6000 : 4000)
  }, [])

  const close = (v: boolean | string | null) => {
    if (!ask) return
    ask.res(v)
    setAsk(null)
  }
  const cancelValue = ask?.o.input ? null : false

  return (
    <Ui.Provider value={{ confirm, prompt, toast }}>
      <ToastsCtx.Provider value={{ toasts, dismiss: (id) => setToasts((t) => t.filter((x) => x.id !== id)) }}>
      {children}
      <Sheet open={!!ask} onClose={() => close(cancelValue)} title={ask?.o.title ?? ''} variant="modal">
        {ask && (
          <form className="sheet-body" onSubmit={(e: FormEvent) => { e.preventDefault(); close(ask.o.input ? value : true) }}>
            <h3 className="sheet-title">{ask.o.title}</h3>
            {ask.o.body && <p className="muted">{ask.o.body}</p>}
            {ask.o.input && (
              <label>
                {ask.o.input.label}
                <input value={value} onChange={(e) => setValue(e.target.value)} maxLength={80} autoFocus required />
              </label>
            )}
            <div className="dlg-actions">
              <button type="button" className="btn" onClick={() => close(cancelValue)}>Hủy</button>
              <button className={'btn ' + (ask.o.danger ? 'danger-solid' : 'primary')}>{ask.o.ok}</button>
            </div>
          </form>
        )}
      </Sheet>
      <ToastList />
      </ToastsCtx.Provider>
    </Ui.Provider>
  )
}
