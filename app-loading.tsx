import Image from 'next/image'
import { store } from '@/config/store'
export default function Loading() {
  return (
    <div role="status" className="loading">
      <Image src={store.logo} width={125} height={125} alt="Carregando a loja" />
      <span />
    </div>
  )
}
