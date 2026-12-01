import Swal from 'sweetalert2'
import type { SweetAlertIcon } from 'sweetalert2'

const SCROLL_CONTAINER_SELECTOR = '.app-layout-outlet'

function getPageScrollTop(): number {
  const container = document.querySelector<HTMLElement>(SCROLL_CONTAINER_SELECTOR)
  return container?.scrollTop ?? window.scrollY
}

function setPageScrollTop(scrollTop: number): void {
  const container = document.querySelector<HTMLElement>(SCROLL_CONTAINER_SELECTOR)
  if (container) {
    container.scrollTop = scrollTop
  } else {
    window.scrollTo(0, scrollTop)
  }
}

function restorePageScroll(scrollTop: number): void {
  setPageScrollTop(scrollTop)
  requestAnimationFrame(() => setPageScrollTop(scrollTop))
}

const showAlert = ({
  type = 'info' as SweetAlertIcon, // success | error | warning | info | question
  title = '',
  text = '',
  showCancelButton = false,
  confirmButtonText = 'Ok',
  cancelButtonText = 'Cancelar',
  confirmButtonColor = '#1a3d37',
  cancelButtonColor = '#e31818',
  onConfirm = () => {},
  onCancel = () => {},
  toast = false,
}: {
  type?: SweetAlertIcon
  title?: string
  text?: string
  showCancelButton?: boolean
  confirmButtonText?: string
  cancelButtonText?: string
  confirmButtonColor?: string
  cancelButtonColor?: string
  onConfirm?: () => void | Promise<void>
  onCancel?: () => void
  toast?: boolean
}) => {
  if (toast) {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: type,
      title: text || title,
      showConfirmButton: false,
      timer: 5000,
      timerProgressBar: true,
      background: '#fff',
    })
  } else {
    const savedScrollTop = getPageScrollTop()

    Swal.fire({
      icon: type,
      title,
      text,
      showCancelButton,
      confirmButtonText,
      cancelButtonText,
      confirmButtonColor,
      cancelButtonColor,
      reverseButtons: true,
      heightAuto: false,
      returnFocus: false,
      didOpen: () => restorePageScroll(savedScrollTop),
      willClose: () => restorePageScroll(savedScrollTop),
    }).then(async (result) => {
      restorePageScroll(savedScrollTop)

      if (result.isConfirmed) {
        await onConfirm()
        restorePageScroll(savedScrollTop)
        window.setTimeout(() => restorePageScroll(savedScrollTop), 0)
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        onCancel()
      }

      restorePageScroll(savedScrollTop)
    })
  }
}

export default showAlert
