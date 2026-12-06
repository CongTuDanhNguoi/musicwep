// Chữ ký của web: chỉ dùng chữ Latin. Hai dòng, đường kẻ hổ phách ở giữa có chấm trăng.
export function Logo({ big = false }: { big?: boolean }) {
  return (
    <span className={'logo' + (big ? ' big' : '')}>
      <b>Bạch Câu</b>
      <i aria-hidden="true" />
      <small>HIÊN</small>
    </span>
  )
}
