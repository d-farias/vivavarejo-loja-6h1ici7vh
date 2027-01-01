/* Rodapé limpo do modelo /modelo-novo, em colunas, no estilo Grow+. */
import { Link } from 'react-router-dom'

type Props = {
  whatsappHref: string
  WhatsAppIcon: (props: { className?: string }) => React.ReactNode
}

export const RodapeGrow = ({ whatsappHref, WhatsAppIcon }: Props) => (
  <footer className="border-t border-[#E5E7EB] bg-white">
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-12 grid gap-10 sm:grid-cols-3">
      <div>
        <p className="text-base font-bold tracking-[0.18em] text-[#1F2937]">VIVAVAREJO</p>
        <p className="mt-2 text-sm text-[#4B5563]">Rotinas e liderança para o varejo</p>
      </div>

      <nav aria-label="Atendimento">
        <h4 className="text-xs uppercase tracking-widest text-[#4B5563] mb-3">Atendimento</h4>
        <ul className="space-y-2 text-sm" role="list">
          <li>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[#4B5563] hover:text-[#1F2937] underline underline-offset-4"
            >
              <WhatsAppIcon className="size-4" />
              <span>(48) 99181-7542</span>
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          </li>
          <li>
            <a
              href="mailto:contato@vivavarejo.com"
              className="text-[#4B5563] hover:text-[#1F2937] underline underline-offset-4"
            >
              contato@vivavarejo.com
            </a>
          </li>
        </ul>
      </nav>

      <nav aria-label="Legal">
        <h4 className="text-xs uppercase tracking-widest text-[#4B5563] mb-3">Legal</h4>
        <ul className="space-y-2 text-sm" role="list">
          <li>
            <Link
              to="/privacidade"
              className="text-[#4B5563] hover:text-[#1F2937] underline underline-offset-4"
            >
              Política de privacidade
            </Link>
          </li>
          <li>
            <Link
              to="/termos"
              className="text-[#4B5563] hover:text-[#1F2937] underline underline-offset-4"
            >
              Termos de uso
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  </footer>
)
