import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Spinner } from '@/components/ui/spinner'
import { X as IconX } from 'lucide-react'
import { useState } from 'react'
import { apiCall } from '../../lib/api'
import { useAppContext, useModalContext } from '../../lib/store'
import type { XraySubscription } from '../../lib/types'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../ui/input-group'
import { createXraySubscription } from './XraySubscriptions'

type ApiResult = { success: boolean; error?: string; restart_error?: string; started?: boolean }

const isSubscriptionUrl = (value: string) => /^https?:\/\/\S+$/i.test(value)

interface Props {
  /** Подписка добавлена — родитель открывает выбор основного сервера. */
  onSubscriptionSaved: (sub: XraySubscription) => void
}

/** Окно «Добавить подписку»: ссылка из личного кабинета, дальше всё настраивается само. */
export function ImportModal({ onSubscriptionSaved }: Props) {
  const { showToast, state } = useAppContext({ includeConfigs: true })
  const { modals, dispatch } = useModalContext()
  const [url, setUrl] = useState('')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const trimmed = url.trim()
  const valid = isSubscriptionUrl(trimmed)

  function close() {
    dispatch({ type: 'SHOW_MODAL', modal: 'showImportModal', show: false })
    setTimeout(() => {
      setUrl('')
      setError(null)
    }, 300)
  }

  /**
   * Подписка добавляется в фоне, без окна настроек: загружаем её, чтобы взять название
   * и тег у провайдера, и сохраняем. Настройки потом меняются кнопкой ✎ у подписки.
   */
  // TODO(Кирилл): Вот тебе задачка с любовью Кирилл —
  // при добавлении подписки она скачивается дважды: первый раз, чтобы узнать название,
  // второй — при сохранении. Объединить это можно, но придётся заметно переделать
  // сохранение подписки, а выигрыш — один запрос при добавлении.
  // Вторая половина — post_subscription в backend/src/subscriptions/mod.rs.
  async function add() {
    if (!valid || adding) return
    setError(null)
    setAdding(true)
    const existingTags = state.configs
      .map((c) => c.file.match(/04_outbounds(?:_sub)?\.([\w-]+)\.json$/)?.[1])
      .filter((t): t is string => !!t)
    const draft = createXraySubscription(trimmed, existingTags)
    try {
      const preview = await apiCall<ApiResult & { title?: string; suggested_tag?: string; hwid?: string }>(
        'POST',
        'subscriptions/preview',
        {
          ...draft,
          auto_tag: true,
        }
      )
      if (!preview.success) throw new Error(preview.error || 'Не удалось получить подписку')
      const res = await apiCall<ApiResult & { subscription?: XraySubscription }>('POST', 'subscriptions', {
        ...draft,
        tag: preview.suggested_tag || draft.tag,
        title: preview.title ?? '',
        // тот же HWID, с которым роутер только что скачал подписку
        hwid: preview.hwid || draft.hwid,
        auto_tag: true,
      })
      if (!res.success || !res.subscription) throw new Error(res.error || 'Не удалось добавить подписку')
      if (res.restart_error)
        showToast(
          res.restart_error.startsWith('Не удалось') ? res.restart_error : `Не удалось перезапустить Xray: ${res.restart_error}`,
          'error'
        )
      // Первая подписка на остановленном XKeen — роутер запустил его сам.
      if (res.started) showToast('XKeen запущен')
      close()
      onSubscriptionSaved(res.subscription)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setAdding(false)
    }
  }

  return (
    <Dialog open={modals.showImportModal} onOpenChange={(open) => !open && close()}>
      <DialogContent className="flex w-full max-w-[min(calc(100%-2rem),480px)]! flex-col">
        <DialogHeader className="pb-1">
          <DialogTitle className="pb-1">Добавить подписку</DialogTitle>
          <DialogDescription>Вставьте ссылку на подписку из личного кабинета</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 pt-1">
          <InputGroup>
            <InputGroupInput
              autoFocus
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={url}
              onChange={(e) => {
                setUrl(e.target.value)
                setError(null)
              }}
              onKeyDown={(e) => e.key === 'Enter' && void add()}
              disabled={adding}
              placeholder="https://…"
              aria-label="Ссылка на подписку"
              aria-invalid={!!error}
              className={url ? 'pr-7' : ''}
            />
            <InputGroupAddon align="inline-end">
              {url && !adding && (
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label="Очистить"
                  onClick={() => {
                    setUrl('')
                    setError(null)
                  }}
                  className="text-muted-foreground hover:text-destructive hover:bg-transparent!"
                >
                  <IconX size={13} />
                </Button>
              )}
            </InputGroupAddon>
          </InputGroup>

          {error && <p className="text-[14px] break-words text-[var(--rd-error-text)]">{error}</p>}
          {!error && trimmed && !valid && <p className="text-[14px] text-[var(--rd-caption)]">Ссылка на подписку начинается с https://</p>}

          <button type="button" onClick={() => void add()} disabled={!valid || adding} className="rd-btn w-full">
            {adding ? (
              <>
                <Spinner className="size-4" /> Загружаю подписку…
              </>
            ) : (
              'Добавить'
            )}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
