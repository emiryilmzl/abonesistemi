import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getCities, getDistrictsByCityCode, getNeighbourhoodsByCityCodeAndDistrict } from 'turkey-neighbourhoods'
import {
  ArrowRight, BadgePercent, Bell, Box, Calendar, Check, CheckCircle2, ChevronDown,
  ChevronRight, Clock, CreditCard, Filter, Heart, Home as HomeIcon, Info, LayoutDashboard,
  ListOrdered, LogOut, MapPin, Minus, Package, PackageCheck, Pause, Play,
  Plus, RefreshCw, Search, Settings, Shield, ShoppingBag, ShoppingCart, Star,
  Truck, User as UserIcon, Users, X, Zap, type LucideIcon,
} from 'lucide-react'
import { useUserStore } from './store/userStore'
import { useCartStore } from './store/cartStore'
import { useFavoritesStore } from './store/favoritesStore'
import { useAddressStore } from './store/addressStore'
import { useAutoshipStore } from './store/autoshipStore'
import { api } from './api'
import { mockCategories } from './data/mockCategories'
import { mockProducts, getProductById } from './data/mockProducts'
import { mockAddresses } from './data/mockAddresses'
import { mockUsers } from './data/mockUsers'
import { mockPaymentMethods } from './data/mockPaymentMethods'
import { mockSettings } from './data/mockSettings'
import { calculateAutoshipPrice, formatCurrency, getItemUnitPrice, calculateCartSubtotal, calculateDiscountTotal, calculateShippingTotal, calculateTaxTotal, calculateGrandTotal } from './utils/priceUtils'
import { formatDateShort, todayISO, getNextMonthlyDate } from './utils/dateUtils'
import { simulateOneTimePayment, generateMockPaymentToken } from './utils/mockPaymentUtils'
import { generateOrderNumber } from './utils/orderNumber'
import type { Product } from './types/product'

type IyzicoCheckoutState = {
  status: 'idle' | 'loading' | 'ready' | 'mock' | 'error'
  checkoutFormContent?: string
  paymentPageUrl?: string
  message?: string
}

type AccountOrderRow = {
  id: string
  orderNumber: string
  orderType: string
  createdAt: string
  grandTotal: number
  orderStatus: string
}

// ─── Design Tokens ───
const accent = 'bg-gradient-to-r from-blue-600 to-indigo-600'
const accentText = 'text-blue-600'
const accentHover = 'hover:from-blue-700 hover:to-indigo-700'
const btnPrimary = `inline-flex items-center justify-center gap-2 rounded-xl ${accent} ${accentHover} px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/25 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/30 active:scale-[0.98]`
const btnSecondary = 'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]'
const btnDanger = 'inline-flex items-center justify-center gap-2 rounded-xl bg-red-50 px-5 py-3 text-sm font-semibold text-red-600 transition-all duration-200 hover:bg-red-100 active:scale-[0.98]'
const card = 'rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-300'
const cardHover = 'hover:shadow-lg hover:-translate-y-1 hover:border-gray-200'
const badge = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold'
const emptyFavoriteIds: string[] = []
const turkeyCities = getCities()
  .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  .sort((a, b) => (a.name === 'İstanbul' ? -1 : b.name === 'İstanbul' ? 1 : 0))
const cityCodeByName = new Map(turkeyCities.map(city => [city.name, city.code]))

function getCityCode(cityName: string) {
  return cityCodeByName.get(cityName) ?? ''
}

function IyzicoCheckoutForm({ checkoutFormContent, paymentPageUrl, status, message, onRetry }: IyzicoCheckoutState & { onRetry: () => void }) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!checkoutFormContent || !containerRef.current) return
    const container = containerRef.current
    container.innerHTML = ''
    cleanupIyzicoDom()

    const formRoot = document.createElement('div')
    formRoot.id = 'iyzipay-checkout-form'
    formRoot.className = 'responsive'
    container.appendChild(formRoot)

    const template = document.createElement('template')
    template.innerHTML = checkoutFormContent
    template.content.childNodes.forEach(node => {
      if (node.nodeName.toLowerCase() === 'script') {
        const sourceScript = node as HTMLScriptElement
        const script = document.createElement('script')
        Array.from(sourceScript.attributes).forEach(attribute => script.setAttribute(attribute.name, attribute.value))
        script.text = sourceScript.text
        container.appendChild(script)
      } else {
        container.appendChild(node.cloneNode(true))
      }
    })

    return () => {
      container.innerHTML = ''
      cleanupIyzicoDom()
    }
  }, [checkoutFormContent])

  if (status === 'loading') {
    return (
      <div className="mt-4 w-full max-w-[560px] rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
        <div className="flex min-h-48 flex-col items-center justify-center gap-4 text-center">
          <RefreshCw className="h-6 w-6 animate-spin text-blue-600" />
          <p className="text-sm font-semibold text-gray-700">Güvenli ödeme formu hazırlanıyor...</p>
          <div className="w-full space-y-3">
            <div className="h-10 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-10 animate-pulse rounded-xl bg-gray-100" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-10 animate-pulse rounded-xl bg-gray-100" />
              <div className="h-10 animate-pulse rounded-xl bg-gray-100" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (checkoutFormContent) {
    return (
      <div className="mt-4 w-full max-w-[560px] overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 shadow-sm md:p-5">
        <div ref={containerRef} className="iyzico-embedded-checkout w-full max-w-full overflow-x-auto" />
      </div>
    )
  }

  if (paymentPageUrl) {
    return (
      <div className="mt-4 w-full max-w-[560px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <iframe
          title="iyzico ödeme formu"
          src={paymentPageUrl}
          className="h-[560px] w-full max-w-full border-0 bg-white"
        />
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="mt-4 w-full max-w-[560px] rounded-2xl border border-red-100 bg-red-50 p-5 text-center shadow-sm">
        <X className="mx-auto h-6 w-6 text-red-500" />
        <h3 className="mt-3 text-base font-bold text-red-700">Ödeme formu yüklenemedi. Lütfen tekrar deneyin.</h3>
        {message && <p className="mt-2 text-xs leading-5 text-red-600">{message}</p>}
        <button onClick={onRetry} className={`${btnSecondary} mt-4`}>Tekrar Dene</button>
      </div>
    )
  }

  return (
    <div className="mt-4 w-full max-w-[560px] rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 via-white to-emerald-50 p-5 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-sm">
            <Shield className="h-3.5 w-3.5" /> iyzico güvenli ödeme
          </div>
          <h3 className="mt-4 text-lg font-extrabold text-gray-900">Kart bilgileri iyzico formunda girilecek</h3>
          <p className="mt-2 max-w-xl text-sm leading-6 text-gray-600">
            Kart numarası, CVV ve son kullanma tarihi bu sitede tutulmaz. Ödeme formu bu kutunun içinde güvenli şekilde açılır.
          </p>
          {message && <p className="mt-3 text-xs font-semibold text-blue-700">{message}</p>}
        </div>
        <div className="rounded-xl bg-white p-4 text-right shadow-sm">
          <p className="text-xs font-semibold text-gray-400">Ödeme sağlayıcı</p>
          <p className="text-2xl font-black text-blue-700">iyzico</p>
        </div>
      </div>
    </div>
  )
}

function cleanupIyzicoDom() {
  const win = window as typeof window & { iyziInit?: unknown }
  delete win.iyziInit
  document
    .querySelectorAll('script[src*="iyzipay.com/checkoutform"]')
    .forEach(script => script.remove())
  document
    .querySelectorAll('body > #iyzipay-checkout-form')
    .forEach(node => node.remove())
}

// ─── Navbar ───
function Navbar() {
  const user = useUserStore(s => s.currentUser)
  const logout = useUserStore(s => s.logout)
  const cartItems = useCartStore(s => s.items)
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const accountPath = user?.role === 'ADMIN' ? '/admin' : '/hesabim'

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const query = searchTerm.trim()
    navigate(query ? `/urunler?q=${encodeURIComponent(query)}` : '/urunler')
  }

  const handleLogout = () => {
    setAccountMenuOpen(false)
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl justify-end gap-5 px-4 pt-2 text-xs font-medium text-gray-500">
        <Link to="/about" className="transition hover:text-blue-600">Hakkımızda</Link>
        <Link to="/support" className="transition hover:text-blue-600">Yardım & Destek</Link>
      </div>

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-3 px-4 py-3 md:grid-cols-[180px_minmax(260px,1fr)_auto]">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold">
          <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${accent} text-white`}>
            <Box className="h-5 w-5" />
          </span>
          <span className="bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">Mağaza</span>
        </Link>

        <form onSubmit={handleSearch} className="relative">
          <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={searchTerm}
            onChange={event => setSearchTerm(event.target.value)}
            className="h-11 w-full rounded-lg border border-gray-200 bg-gray-50 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            placeholder="Aradığınız ürün, kategori veya markayı yazın"
          />
        </form>

        <nav className="flex flex-wrap items-center gap-2 md:justify-end">
            <Link to="/sepet" className="relative inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]">
              <ShoppingCart className="h-5 w-5 text-gray-600" />
              <span>Sepetim</span>
              {cartItems.length > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">{cartItems.length}</span>
              )}
            </Link>
            <Link to="/favorilerim" className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all duration-200 hover:border-gray-300 hover:bg-gray-50 active:scale-[0.98]">
              <Heart className="h-5 w-5 text-gray-600" />
              <span>Favorilerim</span>
            </Link>
            {user ? (
              <div
                className="relative"
                onMouseEnter={() => setAccountMenuOpen(true)}
                onMouseLeave={() => setAccountMenuOpen(false)}
              >
                <Link className={`${btnPrimary} ${accountMenuOpen ? 'shadow-xl shadow-blue-500/35' : ''}`} to={accountPath}>
                  <UserIcon className="h-4 w-4" />
                  {user.role === 'ADMIN' ? 'Admin' : 'Hesabım'}
                  <ChevronDown className={`h-4 w-4 transition ${accountMenuOpen ? 'rotate-180' : ''}`} />
                </Link>

                <div className={`absolute right-0 top-full z-[80] w-60 pt-2 transition duration-150 ${accountMenuOpen ? 'visible translate-y-0 opacity-100' : 'invisible -translate-y-1 opacity-0'}`}>
                  <div className="overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-xl shadow-gray-900/12">
                    <Link to={accountPath} className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600">
                      <UserIcon className="h-4 w-4 text-gray-400" />
                      Profilim
                    </Link>
                    <Link to="/hesabim/siparislerim" className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600">
                      <ListOrdered className="h-4 w-4 text-gray-400" />
                      Siparişlerim
                    </Link>
                    <Link to="/hesabim/ayarlar" className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600">
                      <Settings className="h-4 w-4 text-gray-400" />
                      Ayarlar
                    </Link>
                    <Link to="/hesabim/kuponlar" className="flex items-center gap-3 px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 hover:text-blue-600">
                      <BadgePercent className="h-4 w-4 text-gray-400" />
                      İndirim Kuponları
                    </Link>
                    <button onClick={handleLogout} className="mt-2 flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50">
                      <LogOut className="h-4 w-4" />
                      Çıkış Yap
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <Link className={btnPrimary} to="/giris">
                <UserIcon className="h-4 w-4" />
                Giriş Yap
              </Link>
            )}
        </nav>
      </div>
    </header>
  )
}

// ─── Footer ───
function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-12">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-lg font-bold"><Box className={`h-5 w-5 ${accentText}`} /> Mağaza</div>
            <p className="mt-3 text-sm leading-6 text-gray-500">Normal bir e-ticaret mağazası gibi çalışır. İstersen ürünleri otomatik gönderime bağla, her ay indirimli gelsin.</p>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Kategoriler</h4>
            <div className="mt-3 grid gap-2">{mockCategories.slice(0, 4).map(c => <Link key={c.id} to={`/urunler?kategori=${c.id}`} className="text-sm text-gray-500 hover:text-gray-900">{c.name}</Link>)}</div>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Bilgi</h4>
            <div className="mt-3 grid gap-2">
              <Link to="/otomatik-gonderim" className="text-sm text-gray-500 hover:text-gray-900">Otomatik Gönderim</Link>
              <Link to="/yardim" className="text-sm text-gray-500 hover:text-gray-900">Yardım / SSS</Link>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900">Güvenlik</h4>
            <p className="mt-3 text-xs leading-5 text-gray-400">Kart bilgileri düz metin saklanmaz. Ödeme sağlayıcısı (iyzico/Stripe) kartı token olarak saklar. Bu demo ortamda mock token kullanılmaktadır.</p>
          </div>
        </div>
        <div className="mt-8 border-t border-gray-200 pt-6 text-center text-xs text-gray-400">© 2026 Mağaza — Jenerik E-Ticaret + Otomatik Gönderim Sistemi</div>
      </div>
    </footer>
  )
}

// ─── Layout Wrappers ───
function PublicLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen flex-col bg-[#fafbfc]"><Navbar /><main className="flex-1">{children}</main><Footer /></div>
}

function Guard({ role, children }: { role?: string; children: React.ReactNode }) {
  const user = useUserStore(s => s.currentUser)
  const location = useLocation()
  if (!user) return <Navigate to="/giris" state={{ from: location }} replace />
  if (role === 'ADMIN' && user.role !== 'ADMIN') return <Navigate to="/hesabim" replace />
  return children
}

// ═══════════════════════════════════════════════
// PUBLIC PAGES
// ═══════════════════════════════════════════════

// ─── Home Page ───
function HomePage() {
  const featuredProducts = mockProducts.filter(p => p.stock > 0).slice(0, 12)
  const autoshipSteps: Array<[string, string, string, LucideIcon]> = [
    ['1', 'Ürünü Seç', 'Mağazadan istediğin ürünü sepetine ekle.', ShoppingBag],
    ['2', 'Sepette Otomatik Gönderimi Aç', 'Sepette ürün satırında "Otomatik Gönderimle Al" seçeneğini aktif et.', RefreshCw],
    ['3', 'Her Ay Kapına Gelsin', 'İlk ödeme hemen alınır. Sonraki aylarda aynı gün otomatik ödeme ve gönderim yapılır.', Truck],
  ]

  return (
    <PublicLayout>
      {/* Popüler Kategoriler */}
      <section className="mx-auto max-w-7xl px-4 py-10">
        <div className="mb-8"><p className={`text-sm font-bold uppercase tracking-wider ${accentText}`}>Kategoriler</p><h2 className="mt-2 text-3xl font-extrabold text-gray-900">Popüler Kategoriler</h2></div>
        <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
          {mockCategories.map(cat => (
            <Link key={cat.id} to={`/urunler?kategori=${cat.id}`} className={`${card} ${cardHover} group overflow-hidden`}>
              <div className="relative h-32 overflow-hidden"><img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /></div>
              <div className="p-4"><h3 className="font-bold text-gray-900">{cat.name}</h3><p className="mt-1 text-xs text-gray-500 line-clamp-2">{cat.description}</p></div>
            </Link>
          ))}
        </div>
      </section>

      {/* Öne Çıkan Ürünler */}
      <section className="mx-auto max-w-7xl px-4 pb-16">
        <div className="mb-8"><p className={`text-sm font-bold uppercase tracking-wider ${accentText}`}>Ürünler</p><h2 className="mt-2 text-3xl font-extrabold text-gray-900">Öne Çıkan Ürünler</h2></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* 3 Adımlı Otomatik Gönderim */}
      <section className="bg-gradient-to-br from-blue-50 via-indigo-50 to-violet-50 py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="mb-10 text-center"><p className={`text-sm font-bold uppercase tracking-wider ${accentText}`}>Nasıl Çalışır?</p><h2 className="mt-2 text-3xl font-extrabold text-gray-900">Otomatik Gönderim 3 Adımda</h2></div>
          <div className="grid gap-6 md:grid-cols-3">
            {autoshipSteps.map(([num, title, desc, Icon]) => (
              <div key={String(num)} className={`${card} relative overflow-hidden p-8`}>
                <div className="absolute -right-4 -top-4 text-8xl font-black text-blue-50">{String(num)}</div>
                <div className="relative">
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white"><Icon className="h-6 w-6" /></div>
                  <h3 className="text-xl font-bold text-gray-900">{String(title)}</h3>
                  <p className="mt-2 text-sm leading-6 text-gray-500">{String(desc)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SSS Kısa */}
      <section className="mx-auto max-w-4xl px-4 py-16">
        <div className="mb-8 text-center"><h2 className="text-3xl font-extrabold text-gray-900">Sıkça Sorulan Sorular</h2></div>
        <div className="grid gap-3">
          {[
            ['Otomatik gönderim nedir?', 'Seçtiğiniz ürünleri her ay otomatik olarak size gönderen bir hizmettir. İlk ödeme hemen alınır, sonraki aylarda aynı gün kartınızdan otomatik ödeme alınır.'],
            ['Kartımdan ne zaman ödeme alınır?', 'İlk ödeme siparişi onayladığınızda alınır. Sonraki ödemeler her ay aynı gün (ilk ödeme gününüz) otomatik olarak alınır.'],
            ['İstediğim zaman iptal edebilir miyim?', 'Evet! Hesabınızdan istediğiniz zaman otomatik gönderimi duraklatabilir, erteleyebilir veya tamamen iptal edebilirsiniz.'],
            ['Tek seferlik alışveriş yapabilir miyim?', 'Elbette! Sepette her ürün için "Tek Seferlik Al" veya "Otomatik Gönderimle Al" seçeneğini ayrı ayrı belirleyebilirsiniz.'],
            ['İndirim oranını kim belirler?', 'İndirim oranı her ürün için admin tarafından belirlenir. Otomatik gönderime bağladığınız ürünlerde bu indirim otomatik uygulanır.'],
            ['Ödeme başarısız olursa ne olur?', 'Ödeme başarısız olursa size bildirim gönderilir. Kart bilgilerinizi güncelleyebilir veya başka bir kart ekleyebilirsiniz.'],
          ].map(([q, a]) => (
            <details key={String(q)} className={`${card} group p-5`}>
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-gray-900">
                {String(q)}
                <ChevronDown className="h-4 w-4 text-gray-400 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">{String(a)}</p>
            </details>
          ))}
        </div>
      </section>
    </PublicLayout>
  )
}

// ─── Product Card ───
function ProductCard({ product: p }: { product: Product }) {
  const user = useUserStore(s => s.currentUser)
  const addToCart = useCartStore(s => s.addToCart)
  const navigate = useNavigate()
  const isFavorite = useFavoritesStore(s => user ? s.isFavorite(user.id, p.id) : false)
  const toggleFavorite = useFavoritesStore(s => s.toggleFavorite)
  const handleFavorite = () => {
    if (!user) {
      navigate('/favorilerim')
      return
    }
    toggleFavorite(user.id, p.id)
  }

  return (
    <div className={`${card} ${cardHover} group flex flex-col overflow-hidden`}>
      <Link to={`/urun/${p.slug}`} className="relative block h-48 overflow-hidden bg-gray-50">
        <img src={p.imageUrl} alt={p.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
        {p.isAutoshipEligible && (
          <span className={`absolute left-3 top-3 ${badge} bg-blue-600 text-white`}><RefreshCw className="h-3 w-3" /> Otomatik gönderimde %{p.autoshipDiscountPercent} indirim</span>
        )}
        {p.compareAtPrice && (
          <span className={`absolute right-3 top-3 ${badge} bg-red-500 text-white`}>İndirimli</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <p className={`text-xs font-bold uppercase tracking-wider ${accentText}`}>{mockCategories.find(c => c.id === p.categoryId)?.name}</p>
        <Link to={`/urun/${p.slug}`} className="mt-1 text-sm font-bold text-gray-900 hover:text-blue-600 line-clamp-1">{p.name}</Link>
        <p className="mt-1 text-xs text-gray-500 line-clamp-2">{p.description}</p>
        <div className="mt-auto pt-3">
          <div className="flex items-center gap-1 text-xs text-amber-500">
            {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-3 w-3 ${i < Math.round(p.rating) ? 'fill-amber-400' : 'fill-gray-200 text-gray-200'}`} />)}
            <span className="ml-1 text-gray-400">({p.reviewCount})</span>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-lg font-extrabold text-gray-900">{formatCurrency(p.price)}</span>
            {p.compareAtPrice && <span className="text-sm text-gray-400 line-through">{formatCurrency(p.compareAtPrice)}</span>}
          </div>
          {p.isAutoshipEligible && (
            <p className="mt-1 text-xs font-medium text-blue-600">Otomatik gönderimle {formatCurrency(calculateAutoshipPrice(p))}</p>
          )}
        </div>
        <div className="mt-3 flex gap-2">
          <button onClick={() => addToCart(p)} className={`${btnPrimary} w-full !py-2.5 !text-xs`}><ShoppingCart className="h-3.5 w-3.5" /> Sepete Ekle</button>
          <button onClick={handleFavorite} className={`${btnSecondary} !py-2.5 !px-3 !text-xs ${isFavorite ? '!border-red-200 !bg-red-50 !text-red-600' : ''}`} aria-label="Favorilere ekle">
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Product List Page ───
function ProductListPage() {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const queryFromUrl = params.get('q') ?? ''
  const catFromUrl = params.get('kategori') ?? ''
  const [search, setSearch] = useState(queryFromUrl)
  const [selectedCat, setSelectedCat] = useState('')
  const [sort, setSort] = useState('popular')
  const [autoshipOnly, setAutoshipOnly] = useState(false)

  useEffect(() => {
    setSearch(queryFromUrl)
  }, [queryFromUrl])

  const activeCat = selectedCat || catFromUrl

  let filtered = mockProducts.filter(p => p.isActive)
  if (activeCat) filtered = filtered.filter(p => p.categoryId === activeCat)
  if (autoshipOnly) filtered = filtered.filter(p => p.isAutoshipEligible)
  if (search) filtered = filtered.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))

  if (sort === 'price-asc') filtered.sort((a, b) => a.price - b.price)
  else if (sort === 'price-desc') filtered.sort((a, b) => b.price - a.price)
  else if (sort === 'autoship') filtered.sort((a, b) => b.autoshipDiscountPercent - a.autoshipDiscountPercent)
  else if (sort === 'rating') filtered.sort((a, b) => b.rating - a.rating)

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Ürünler</h1>
        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          {/* Sol Filtre */}
          <aside className="w-full shrink-0 lg:w-64">
            <div className={`${card} p-5`}>
              <h3 className="flex items-center gap-2 font-bold text-gray-900"><Filter className="h-4 w-4" /> Filtreler</h3>
              <div className="mt-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Arama</label>
                <div className="relative mt-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" /><input value={search} onChange={e => setSearch(e.target.value)} className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none" placeholder="Ürün ara..." /></div>
              </div>
              <div className="mt-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Kategori</label>
                <select value={activeCat} onChange={e => setSelectedCat(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 p-2 text-sm focus:border-blue-500 focus:outline-none">
                  <option value="">Tüm Kategoriler</option>
                  {mockCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="mt-4">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={autoshipOnly} onChange={e => setAutoshipOnly(e.target.checked)} className="rounded border-gray-300 text-blue-600" />
                  Otomatik gönderime uygun
                </label>
              </div>
              <div className="mt-4">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500">Sıralama</label>
                <select value={sort} onChange={e => setSort(e.target.value)} className="mt-1 w-full rounded-lg border border-gray-200 p-2 text-sm focus:border-blue-500 focus:outline-none">
                  <option value="popular">Popüler</option>
                  <option value="price-asc">Fiyat (Artan)</option>
                  <option value="price-desc">Fiyat (Azalan)</option>
                  <option value="autoship">Otomatik Gönderim İndirimi</option>
                  <option value="rating">Puan</option>
                </select>
              </div>
            </div>
          </aside>
          {/* Ürün Grid */}
          <div className="flex-1">
            <p className="mb-4 text-sm text-gray-500">{filtered.length} ürün bulundu</p>
            {filtered.length === 0 ? (
              <div className={`${card} flex flex-col items-center p-12 text-center`}><Package className="h-12 w-12 text-gray-300" /><p className="mt-4 text-lg font-semibold text-gray-600">Ürün bulunamadı</p></div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">{filtered.map(p => <ProductCard key={p.id} product={p} />)}</div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Product Detail Page ───
function ProductDetailPage() {
  const { slug } = useParams()
  const product = mockProducts.find(p => p.slug === slug)
  const user = useUserStore(s => s.currentUser)
  const addToCart = useCartStore(s => s.addToCart)
  const navigate = useNavigate()
  const isFavorite = useFavoritesStore(s => user && product ? s.isFavorite(user.id, product.id) : false)
  const toggleFavorite = useFavoritesStore(s => s.toggleFavorite)
  const [qty, setQty] = useState(1)
  const [tab, setTab] = useState('desc')

  if (!product) return <PublicLayout><div className="flex min-h-[60vh] items-center justify-center"><p className="text-gray-500">Ürün bulunamadı.</p></div></PublicLayout>

  const cat = mockCategories.find(c => c.id === product.categoryId)
  const handleFavorite = () => {
    if (!user) {
      navigate('/favorilerim')
      return
    }
    toggleFavorite(user.id, product.id)
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-gray-500">
          <Link to="/" className="hover:text-blue-600">Ana Sayfa</Link><ChevronRight className="h-3 w-3" />
          <Link to="/urunler" className="hover:text-blue-600">Ürünler</Link><ChevronRight className="h-3 w-3" />
          {cat && <><Link to={`/urunler?kategori=${cat.id}`} className="hover:text-blue-600">{cat.name}</Link><ChevronRight className="h-3 w-3" /></>}
          <span className="text-gray-900">{product.name}</span>
        </div>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* Görsel */}
          <div className={`${card} overflow-hidden`}>
            <img src={product.imageUrl} alt={product.name} className="h-96 w-full object-cover lg:h-[500px]" />
          </div>

          {/* Bilgi */}
          <div>
            <p className={`text-sm font-bold uppercase tracking-wider ${accentText}`}>{product.brandName}</p>
            <h1 className="mt-2 text-3xl font-extrabold text-gray-900">{product.name}</h1>
            <div className="mt-3 flex items-center gap-3">
              <div className="flex items-center gap-1">{Array.from({ length: 5 }).map((_, i) => <Star key={i} className={`h-4 w-4 ${i < Math.round(product.rating) ? 'fill-amber-400 text-amber-400' : 'fill-gray-200 text-gray-200'}`} />)}</div>
              <span className="text-sm text-gray-500">{product.rating} ({product.reviewCount} yorum)</span>
            </div>

            <div className="mt-5 flex items-end gap-3">
              <span className="text-3xl font-extrabold text-gray-900">{formatCurrency(product.price)}</span>
              {product.compareAtPrice && <span className="text-lg text-gray-400 line-through">{formatCurrency(product.compareAtPrice)}</span>}
            </div>

            {product.isAutoshipEligible && (
              <div className="mt-3 flex items-center gap-2"><RefreshCw className={`h-4 w-4 ${accentText}`} /><span className="text-sm font-semibold text-blue-600">Otomatik gönderimle {formatCurrency(calculateAutoshipPrice(product))} (%{product.autoshipDiscountPercent} indirim)</span></div>
            )}

            <p className="mt-4 text-sm text-gray-500">{product.stock > 0 ? <span className="font-semibold text-emerald-600">✓ Stokta ({product.stock} adet)</span> : <span className="font-semibold text-red-500">✗ Stok dışı</span>}</p>
            <p className="mt-4 leading-7 text-gray-600">{product.description}</p>

            {/* Adet + Sepete Ekle */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center rounded-xl border border-gray-200">
                <button onClick={() => setQty(q => Math.max(product.minOrderQuantity, q - 1))} className="px-3 py-2.5 text-gray-500 hover:text-gray-900"><Minus className="h-4 w-4" /></button>
                <span className="w-10 text-center font-bold">{qty}</span>
                <button onClick={() => setQty(q => Math.min(product.maxOrderQuantity, q + 1))} className="px-3 py-2.5 text-gray-500 hover:text-gray-900"><Plus className="h-4 w-4" /></button>
              </div>
              <button onClick={() => addToCart(product, qty)} className={`${btnPrimary} flex-1`}><ShoppingCart className="h-4 w-4" /> Sepete Ekle</button>
              <button onClick={handleFavorite} className={`${btnSecondary} ${isFavorite ? '!border-red-200 !bg-red-50 !text-red-600' : ''}`}>
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-red-500 text-red-500' : ''}`} />
                {isFavorite ? 'Favorilerde' : 'Favorilere Ekle'}
              </button>
            </div>

            {/* Otomatik Gönderim Bilgi Kutusu */}
            {product.isAutoshipEligible ? (
              <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
                <div className="flex items-center gap-2 font-bold text-blue-700"><RefreshCw className="h-5 w-5" /> Otomatik gönderime uygun</div>
                <p className="mt-2 text-sm text-blue-600">Bu ürünü sepette otomatik gönderime ekleyerek her ay düzenli gönderim alabilir ve %{product.autoshipDiscountPercent} indirim kazanabilirsiniz.</p>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-5">
                <p className="text-sm text-gray-500"><Info className="mr-1 inline h-4 w-4" /> Bu ürün şu anda otomatik gönderime uygun değildir.</p>
              </div>
            )}
          </div>
        </div>

        {/* Sekmeler */}
        <div className="mt-12">
          <div className="flex gap-1 border-b border-gray-200">
            {[['desc', 'Ürün Açıklaması'], ['specs', 'Özellikler'], ['shipping', 'Teslimat ve İade'], ['autoship', 'Otomatik Gönderim'], ['reviews', 'Yorumlar']].map(([k, v]) => (
              <button key={k} onClick={() => setTab(k)} className={`px-4 py-3 text-sm font-semibold transition ${tab === k ? `${accentText} border-b-2 border-blue-600` : 'text-gray-500 hover:text-gray-700'}`}>{v}</button>
            ))}
          </div>
          <div className={`${card} mt-4 p-6`}>
            {tab === 'desc' && <p className="leading-7 text-gray-600">{product.description}</p>}
            {tab === 'specs' && <div className="grid gap-2 text-sm"><div className="flex justify-between border-b border-gray-100 py-2"><span className="text-gray-500">Marka</span><span className="font-semibold">{product.brandName}</span></div><div className="flex justify-between border-b border-gray-100 py-2"><span className="text-gray-500">Stok</span><span className="font-semibold">{product.stock} adet</span></div><div className="flex justify-between border-b border-gray-100 py-2"><span className="text-gray-500">Min Sipariş</span><span className="font-semibold">{product.minOrderQuantity}</span></div><div className="flex justify-between py-2"><span className="text-gray-500">Maks Sipariş</span><span className="font-semibold">{product.maxOrderQuantity}</span></div></div>}
            {tab === 'shipping' && <p className="leading-7 text-gray-600">{formatCurrency(mockSettings.freeShippingThreshold)} ve üzeri siparişlerde kargo ücretsizdir. Altında kargo ücreti {formatCurrency(mockSettings.shippingFee)}'dir.</p>}
            {tab === 'autoship' && (product.isAutoshipEligible ? <p className="leading-7 text-gray-600">Bu ürünü sepette otomatik gönderime eklerseniz her ay %{product.autoshipDiscountPercent} indirimle otomatik olarak gönderilir. İstediğiniz zaman iptal edebilirsiniz.</p> : <p className="text-gray-500">Bu ürün otomatik gönderime uygun değildir.</p>)}
            {tab === 'reviews' && <p className="text-gray-500">{product.reviewCount} yorum · Ortalama {product.rating}/5 puan</p>}
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Categories Page ───
function CategoriesPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Kategoriler</h1>
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {mockCategories.map(cat => (
            <Link key={cat.id} to={`/urunler?kategori=${cat.id}`} className={`${card} ${cardHover} group flex overflow-hidden`}>
              <div className="h-40 w-40 shrink-0 overflow-hidden"><img src={cat.imageUrl} alt={cat.name} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" /></div>
              <div className="flex flex-col justify-center p-5"><h3 className="text-lg font-bold text-gray-900">{cat.name}</h3><p className="mt-2 text-sm text-gray-500">{cat.description}</p><span className={`mt-3 text-sm font-semibold ${accentText}`}>Ürünleri gör →</span></div>
            </Link>
          ))}
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Cart Page ───
function CartPage() {
  const { items, removeItem, updateQuantity, setPurchaseType } = useCartStore()
  const navigate = useNavigate()

  if (items.length === 0) {
    return (
      <PublicLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4">
          <ShoppingCart className="h-16 w-16 text-gray-300" />
          <h2 className="text-2xl font-bold text-gray-600">Sepetiniz boş</h2>
          <p className="text-gray-400">Hemen ürünleri keşfedin ve sepetinize ekleyin.</p>
          <Link to="/urunler" className={btnPrimary}>Ürünleri Keşfet</Link>
        </div>
      </PublicLayout>
    )
  }

  const getP = (pid: string) => getProductById(pid)

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Sepetim</h1>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_380px]">
          {/* Ürün Listesi */}
          <div className="space-y-4">
            {items.map(item => {
              const product = getP(item.productId)
              if (!product) return null
              const unitPrice = getItemUnitPrice(product, item.purchaseType)
              const lineTotal = unitPrice * item.quantity
              const isAutoship = item.purchaseType === 'AUTOSHIP'

              return (
                <div key={item.id} className={`${card} p-5`}>
                  <div className="flex gap-4">
                    <img src={product.imageUrl} alt={product.name} className="h-24 w-24 rounded-xl object-cover" />
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link to={`/urun/${product.slug}`} className="font-bold text-gray-900 hover:text-blue-600">{product.name}</Link>
                          <p className="text-xs text-gray-500">{product.brandName}</p>
                        </div>
                        <button onClick={() => removeItem(item.id)} className="text-gray-400 hover:text-red-500"><X className="h-5 w-5" /></button>
                      </div>

                      {/* Satın Alma Tipi Toggle */}
                      <div className="mt-3 flex items-center gap-2">
                        <button onClick={() => setPurchaseType(item.id, 'ONE_TIME')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${!isAutoship ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                          Tek Seferlik Al
                        </button>
                        {product.isAutoshipEligible ? (
                          <button onClick={() => setPurchaseType(item.id, 'AUTOSHIP')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${isAutoship ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                            <RefreshCw className="mr-1 inline h-3 w-3" /> Otomatik Gönderimle Al
                          </button>
                        ) : (
                          <span className="rounded-lg bg-gray-50 px-3 py-1.5 text-xs text-gray-400">Otomatik gönderim bu ürün için kullanılamaz</span>
                        )}
                      </div>

                      {/* Autoship detay */}
                      {isAutoship && (
                        <div className="mt-2 rounded-lg bg-blue-50 p-3 text-xs">
                          <div className="flex items-center gap-4 text-blue-700">
                            <span><BadgePercent className="mr-1 inline h-3 w-3" /> %{product.autoshipDiscountPercent} indirim</span>
                            <span><Calendar className="mr-1 inline h-3 w-3" /> Her ay otomatik gönderilecek</span>
                            <span><Clock className="mr-1 inline h-3 w-3" /> Sonraki ödeme: {item.nextBillingDate ? formatDateShort(item.nextBillingDate) : '-'}</span>
                          </div>
                        </div>
                      )}

                      {/* Fiyat + Adet */}
                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center rounded-lg border border-gray-200">
                          <button onClick={() => updateQuantity(item.id, item.quantity - 1)} className="px-2.5 py-1.5 text-gray-500 hover:text-gray-900"><Minus className="h-3.5 w-3.5" /></button>
                          <span className="w-8 text-center text-sm font-bold">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, item.quantity + 1)} className="px-2.5 py-1.5 text-gray-500 hover:text-gray-900"><Plus className="h-3.5 w-3.5" /></button>
                        </div>
                        <div className="text-right">
                          {isAutoship && <p className="text-xs text-gray-400 line-through">{formatCurrency(product.price * item.quantity)}</p>}
                          <p className="text-lg font-extrabold text-gray-900">{formatCurrency(lineTotal)}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Sepet Özeti */}
          <div className={`${card} sticky top-20 h-fit p-6`}>
            <h3 className="text-lg font-bold text-gray-900">Sipariş Özeti</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Ara Toplam</span><span className="font-semibold">{formatCurrency(calculateCartSubtotal(items, getP))}</span></div>
              {calculateDiscountTotal(items, getP) > 0 && <div className="flex justify-between text-emerald-600"><span>Otomatik Gönderim İndirimi</span><span className="font-semibold">-{formatCurrency(calculateDiscountTotal(items, getP))}</span></div>}
              <div className="flex justify-between"><span className="text-gray-500">Kargo</span><span className="font-semibold">{calculateShippingTotal(items, getP) === 0 ? <span className="text-emerald-600">Ücretsiz</span> : formatCurrency(calculateShippingTotal(items, getP))}</span></div>
              <div className="border-t border-gray-100 pt-3">
                <div className="flex justify-between"><span className="text-lg font-bold text-gray-900">Genel Toplam</span><span className="text-lg font-extrabold text-gray-900">{formatCurrency(calculateGrandTotal(items, getP))}</span></div>
              </div>
            </div>
            <button onClick={() => navigate('/odeme')} className={`${btnPrimary} mt-6 w-full`}>Ödemeye Geç <ArrowRight className="h-4 w-4" /></button>
            {items.some(i => i.purchaseType === 'AUTOSHIP') && (
              <p className="mt-3 text-xs text-center text-blue-600"><Shield className="mr-1 inline h-3 w-3" /> Kart bilginiz ödeme sağlayıcısında güvenli şekilde saklanacak</p>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

function FavoritesPage() {
  const user = useUserStore(s => s.currentUser)
  const favoriteIds = useFavoritesStore(s => user ? s.getFavorites(user.id) : emptyFavoriteIds)
  const favoriteProducts = favoriteIds
    .map(id => getProductById(id))
    .filter((product): product is Product => Boolean(product))

  if (!user) {
    return (
      <PublicLayout>
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
          <Heart className="h-16 w-16 text-gray-300" />
          <h1 className="text-2xl font-bold text-gray-700">Favorilerim</h1>
          <p className="max-w-md text-gray-500">Favorilerim sayfasını görmek için giriş yapmanız gerekmektedir.</p>
          <Link to="/giris" className={btnPrimary}>Giriş yapmak için buraya tıklayın</Link>
        </div>
      </PublicLayout>
    )
  }

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Favorilerim</h1>
        {favoriteProducts.length === 0 ? (
          <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4 text-center">
            <Heart className="h-16 w-16 text-gray-300" />
            <p className="max-w-md text-gray-400">Henüz favorilere eklediğiniz ürün yok.</p>
            <Link to="/urunler" className={btnPrimary}>Ürünleri Keşfet</Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {favoriteProducts.map(product => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </PublicLayout>
  )
}

// ─── Checkout Page ───
function CheckoutPage() {
  const { items, clearCart } = useCartStore()
  const user = useUserStore(s => s.currentUser)
  const savedAddresses = useAddressStore(s => user ? s.getAddresses(user.id) : [])
  const addSavedAddress = useAddressStore(s => s.addAddress)
  const updateSavedAddress = useAddressStore(s => s.updateAddress)
  const deleteSavedAddress = useAddressStore(s => s.deleteAddress)
  const { createAutoshipFromCheckout, addOrder, addPaymentAttempt, addNotification } = useAutoshipStore()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [consent, setConsent] = useState(false)
  const [processing, setProcessing] = useState(false)
  const allAddresses = user ? [...mockAddresses.filter(a => a.userId === user.id), ...savedAddresses] : []
  const [selectedAddressId, setSelectedAddressId] = useState('new')
  const [editingSelectedAddress, setEditingSelectedAddress] = useState(false)
  const [deleteAddressId, setDeleteAddressId] = useState<string | null>(null)
  const [confirmSaveAddressEdit, setConfirmSaveAddressEdit] = useState(false)
  const [saveAddress, setSaveAddress] = useState(false)
  const [deliveryErrors, setDeliveryErrors] = useState<string[]>([])
  const [paymentErrors, setPaymentErrors] = useState<string[]>([])
  const [iyzicoCheckout, setIyzicoCheckout] = useState<IyzicoCheckoutState>({ status: 'idle' })
  const [deliveryForm, setDeliveryForm] = useState({
    title: '',
    fullName: '',
    phone: '',
    cityCode: '',
    fullAddress: '',
    city: '',
    district: '',
    neighborhood: '',
  })

  if (!user) return <Navigate to="/giris" replace />
  if (items.length === 0) return <Navigate to="/sepet" replace />

  const getP = (pid: string) => getProductById(pid)
  const onetimeItems = items.filter(i => i.purchaseType === 'ONE_TIME')
  const autoshipItems = items.filter(i => i.purchaseType === 'AUTOSHIP')
  const hasAutoship = autoshipItems.length > 0
  const selectedAddress = allAddresses.find(address => address.id === selectedAddressId)
  const canManageSelectedAddress = savedAddresses.some(address => address.id === selectedAddressId)
  const isSelectedAddressLocked = Boolean(selectedAddress) && !editingSelectedAddress
  const editableFieldClass = (locked: boolean) => locked ? 'cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-900'
  const markManualAddressEdit = () => {
    if (!editingSelectedAddress) setSelectedAddressId('new')
  }
  const districtOptions = deliveryForm.cityCode
    ? getDistrictsByCityCode(deliveryForm.cityCode).sort((a, b) => a.localeCompare(b, 'tr'))
    : []
  const neighborhoodOptions = deliveryForm.cityCode && deliveryForm.district
    ? getNeighbourhoodsByCityCodeAndDistrict(deliveryForm.cityCode, deliveryForm.district).sort((a, b) => a.localeCompare(b, 'tr'))
    : []
  const shouldAutoSaveAddress = hasAutoship && !selectedAddress
  const shouldSaveAddress = (saveAddress || shouldAutoSaveAddress) && !selectedAddress
  const pendingAddressId = shouldSaveAddress ? `addr-${Date.now()}` : 'checkout-address'
  const currentAddressId = selectedAddress?.id ?? pendingAddressId
  const requiredDeliveryFields = [
    deliveryForm.fullName,
    deliveryForm.phone,
    deliveryForm.city,
    deliveryForm.district,
    deliveryForm.neighborhood,
    deliveryForm.fullAddress,
  ]
  const validateDelivery = () => {
    const errors: string[] = []
    if (requiredDeliveryFields.some(value => !value.trim())) errors.push('Ad soyad, telefon, il, ilçe, köy/mahalle ve adres alanları zorunludur.')
    if (deliveryForm.phone.length < 10) errors.push('Telefon numarası 10 haneli olmalıdır.')
    if (deliveryForm.phone.startsWith('0')) errors.push('Telefon numaranızı başında 0 olmadan girin.')
    setDeliveryErrors(errors)
    return errors.length === 0
  }
  const validatePayment = () => {
    const errors: string[] = []
    if (hasAutoship && !consent) errors.push('Otomatik gönderim koşullarını onaylamalısınız.')
    if (iyzicoCheckout.status === 'loading') errors.push('iyzico ödeme penceresi hazırlanıyor, lütfen bekleyin.')
    setPaymentErrors(errors)
    return errors.length === 0
  }
  const fillAddressForm = (addressId: string) => {
    setSelectedAddressId(addressId)
    setDeliveryErrors([])
    setEditingSelectedAddress(false)
    const address = allAddresses.find(item => item.id === addressId)
    if (!address) {
      setDeliveryForm({
        title: '',
        fullName: '',
        phone: '',
        cityCode: '',
        fullAddress: '',
        city: '',
        district: '',
        neighborhood: '',
      })
      return
    }
    setDeliveryForm({
      title: address.title,
      fullName: address.fullName,
      phone: address.phone,
      cityCode: getCityCode(address.city),
      fullAddress: address.fullAddress,
      city: address.city,
      district: address.district,
      neighborhood: 'Kayıtlı Adres',
    })
    setSaveAddress(false)
  }
  const buildAddress = (id = `addr-${Date.now()}`) => ({
    id,
    userId: user.id,
    title: deliveryForm.title.trim() || 'Adresim',
    fullName: deliveryForm.fullName.trim(),
    phone: deliveryForm.phone.trim(),
    city: deliveryForm.city.trim(),
    district: deliveryForm.district.trim(),
    fullAddress: `${deliveryForm.neighborhood.trim()} ${deliveryForm.fullAddress.trim()}`.trim(),
    isDefault: allAddresses.length === 0,
  })
  const saveCurrentAddress = () => {
    if (!validateDelivery()) return
    if (editingSelectedAddress && selectedAddress && canManageSelectedAddress) {
      setConfirmSaveAddressEdit(true)
      return
    }
    const newAddress = buildAddress()
    addSavedAddress(newAddress)
    setSelectedAddressId(newAddress.id)
    setSaveAddress(false)
  }
  const confirmSaveEditedAddress = () => {
    if (!selectedAddress || !canManageSelectedAddress) return
    const updatedAddress = buildAddress(selectedAddress.id)
    updateSavedAddress({ ...updatedAddress, isDefault: selectedAddress.isDefault })
    setEditingSelectedAddress(false)
    setConfirmSaveAddressEdit(false)
    setSelectedAddressId(selectedAddress.id)
    setSaveAddress(false)
  }
  const confirmDeleteAddress = () => {
    if (!deleteAddressId) return
    deleteSavedAddress(user.id, deleteAddressId)
    setDeleteAddressId(null)
    setSelectedAddressId('new')
    setEditingSelectedAddress(false)
    setDeliveryForm({
      title: '',
      fullName: '',
      phone: '',
      cityCode: '',
      fullAddress: '',
      city: '',
      district: '',
      neighborhood: '',
    })
  }
  const saveAddressForCheckout = () => {
    if (!shouldSaveAddress) return
    const newAddress = {
      ...buildAddress(pendingAddressId),
      isDefault: allAddresses.length === 0,
    }
    addSavedAddress(newAddress)
    setSelectedAddressId(newAddress.id)
    setSaveAddress(false)
  }
  const initializeIyzicoCheckout = async () => {
    const endpoint = import.meta.env.VITE_IYZICO_EMBEDDED_CHECKOUT_URL as string | undefined
    if (!endpoint) {
      setIyzicoCheckout({
        status: 'mock',
        message: 'Yerel geliştirme modunda gerçek iyzico endpoint adresi tanımlı değil. VITE_IYZICO_EMBEDDED_CHECKOUT_URL verilince bu alanda canlı/sandbox iyzico formu açılır.',
      })
      return
    }

    setIyzicoCheckout({ status: 'loading' })
    try {
      const payload = {
        userId: user.id,
        purchaseType: hasAutoship ? 'AUTOSHIP' : 'ONE_TIME',
        saveCard: hasAutoship,
        address: buildAddress(currentAddressId),
        items: items.map(item => {
          const product = getP(item.productId)
          const unitPrice = product ? getItemUnitPrice(product, item.purchaseType) : 0
          return {
            productId: item.productId,
            productName: product?.name ?? item.productId,
            quantity: item.quantity,
            unitPrice,
            purchaseType: item.purchaseType,
          }
        }),
        totals: {
          subtotal: calculateCartSubtotal(items, getP),
          discountTotal: calculateDiscountTotal(items, getP),
          shippingTotal: calculateShippingTotal(items, getP),
          taxTotal: calculateTaxTotal(items, getP),
          grandTotal: calculateGrandTotal(items, getP),
        },
      }
      const { data } = await api.post(endpoint, payload)
      const response = data?.data ?? data
      const checkoutFormContent = response?.checkoutFormContent ?? response?.CheckoutFormContent
      const paymentPageUrl = response?.paymentPageUrl ?? response?.PaymentPageUrl
      if (!checkoutFormContent && !paymentPageUrl) throw new Error('iyzico ödeme formu alınamadı.')
      setIyzicoCheckout({ status: 'ready', checkoutFormContent, paymentPageUrl })
    } catch (error) {
      const message = error instanceof Error ? error.message : 'iyzico ödeme penceresi başlatılamadı.'
      setIyzicoCheckout({ status: 'error', message })
      setPaymentErrors([message])
    }
  }

  const continueToPayment = async () => {
    if (!validateDelivery()) return
    setStep(2)
    await initializeIyzicoCheckout()
  }

  const handleCheckout = () => {
    if (!validateDelivery() || !validatePayment()) return
    saveAddressForCheckout()
    setProcessing(true)

    setTimeout(() => {
      const payResult = simulateOneTimePayment()
      const now = new Date().toISOString()
      const orderBase = { userId: user.id, createdAt: now }
      const createdOrderNumbers: string[] = []

      // Tek seferlik ürünler için sipariş
      if (onetimeItems.length > 0) {
        const orderId = `ord-${Date.now()}-ot`
        const orderNumber = generateOrderNumber()
        const order = {
          ...orderBase,
          id: orderId,
          orderNumber,
          orderType: 'ONE_TIME' as const,
          items: onetimeItems.map(i => {
            const p = getP(i.productId)!
            return { id: `oi-${Date.now()}-${i.id}`, productId: i.productId, productName: p.name, quantity: i.quantity, unitPrice: p.price, discountPercent: 0, lineTotal: p.price * i.quantity, purchaseType: 'ONE_TIME' as const }
          }),
          subtotal: onetimeItems.reduce((s, i) => s + (getP(i.productId)?.price ?? 0) * i.quantity, 0),
          discountTotal: 0,
          shippingTotal: 29.90,
          taxTotal: 0,
          grandTotal: 0,
          paymentStatus: 'PAID' as const,
          orderStatus: 'PREPARING' as const,
        }
        order.grandTotal = +(order.subtotal + order.shippingTotal).toFixed(2)
        addOrder(order)
        createdOrderNumbers.push(orderNumber)
        addPaymentAttempt({ id: `pa-${Date.now()}-ot`, orderId, userId: user.id, amount: order.grandTotal, status: 'SUCCESS', paymentType: 'ONE_TIME', paymentToken: payResult.token, createdAt: now })
      }

      // Autoship ürünler için
      autoshipItems.forEach(item => {
        const p = getP(item.productId)!
        const discountedPrice = calculateAutoshipPrice(p)
        const orderId = `ord-${Date.now()}-as-${item.id}`
        const orderNumber = generateOrderNumber()
        const subId = `as-${Date.now()}-${item.id}`
        const today = todayISO()
        const nextDate = getNextMonthlyDate(today)

        const order = {
          ...orderBase,
          id: orderId,
          orderNumber,
          orderType: 'AUTOSHIP_INITIAL' as const,
          items: [{ id: `oi-${Date.now()}-${item.id}`, productId: item.productId, productName: p.name, quantity: item.quantity, unitPrice: discountedPrice, discountPercent: p.autoshipDiscountPercent, lineTotal: discountedPrice * item.quantity, purchaseType: 'AUTOSHIP' as const }],
          subtotal: discountedPrice * item.quantity,
          discountTotal: (p.price - discountedPrice) * item.quantity,
          shippingTotal: 29.90,
          taxTotal: 0,
          grandTotal: 0,
          paymentStatus: 'PAID' as const,
          orderStatus: 'PREPARING' as const,
        }
        order.grandTotal = +(order.subtotal + order.shippingTotal).toFixed(2)

        const sub = {
          id: subId, userId: user.id, productId: item.productId, quantity: item.quantity,
          interval: 'MONTHLY' as const, discountPercent: p.autoshipDiscountPercent,
          originalPrice: p.price, discountedPrice, status: 'ACTIVE' as const,
          firstPaymentDate: today, lastBillingDate: today,
          nextBillingDate: nextDate.toISOString().slice(0, 10),
          nextShipmentDate: new Date(nextDate.getTime() + 2 * 86400000).toISOString().slice(0, 10),
          shippingAddressId: currentAddressId,
          savedPaymentMethodId: mockPaymentMethods.find(m => m.userId === user.id)?.id ?? 'pm-1',
          createdAt: today,
        }

        const payment = { id: `pa-${Date.now()}-${item.id}`, subscriptionId: subId, orderId, userId: user.id, amount: order.grandTotal, status: 'SUCCESS' as const, paymentType: 'AUTOSHIP_INITIAL' as const, paymentToken: generateMockPaymentToken(), createdAt: now }

        createAutoshipFromCheckout(sub, order, payment)
        createdOrderNumbers.push(orderNumber)
      })

      addNotification({
        id: `notif-${Date.now()}`, userId: user.id,
        title: 'Ödeme başarılı',
        message: `Siparişiniz başarıyla oluşturuldu. ${hasAutoship ? 'Otomatik gönderimleriniz aktif edildi.' : ''}`,
        type: 'PAYMENT_SUCCESS', isRead: false, createdAt: now,
      })

      clearCart()
      setProcessing(false)
      const primaryOrderNumber = createdOrderNumbers[0] ?? generateOrderNumber()
      localStorage.setItem('lastOrderNumber', primaryOrderNumber)
      navigate('/siparis-basarili', { state: { orderNumber: primaryOrderNumber } })
    }, 1500)
  }

  const steps = ['Teslimat', 'Ödeme & Onay']

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Ödeme</h1>
        {/* Adım göstergesi */}
        <div className="mt-6 flex items-center justify-center gap-4">
          {steps.map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${step > i + 1 ? 'bg-emerald-500 text-white' : step === i + 1 ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
                {step > i + 1 ? <Check className="h-4 w-4" /> : i + 1}
              </div>
              <span className={`text-sm font-semibold ${step === i + 1 ? 'text-gray-900' : 'text-gray-400'}`}>{s}</span>
              {i < steps.length - 1 && <div className="mx-2 h-px w-12 bg-gray-200" />}
            </div>
          ))}
        </div>

        <div className={`${card} mt-8 p-6`}>
          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900">Teslimat Bilgileri</h2>
              {allAddresses.length > 0 && (
                <div className="mt-4">
                  <label className="text-sm font-semibold text-gray-700">Kayıtlı Adreslerim</label>
                  <select value={selectedAddressId} onChange={e => fillAddressForm(e.target.value)} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none">
                    {allAddresses.map(address => <option key={address.id} value={address.id}>{address.title} - {address.city}/{address.district}</option>)}
                    <option value="new">Yeni adres gir</option>
                  </select>
                </div>
              )}
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div><label className="text-sm font-semibold text-gray-700">Adrese İsim Ver</label><input disabled={isSelectedAddressLocked} value={deliveryForm.title} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, title: e.target.value })) }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${editableFieldClass(isSelectedAddressLocked)}`} placeholder="Ev, İş, Aile Evi (Opsiyonel)" /></div>
                <div><label className="text-sm font-semibold text-gray-700">Ad Soyad</label><input disabled={isSelectedAddressLocked} value={deliveryForm.fullName} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, fullName: e.target.value })) }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${editableFieldClass(isSelectedAddressLocked)}`} /></div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">Telefon</label>
                  <input disabled={isSelectedAddressLocked} value={deliveryForm.phone} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })) }} inputMode="numeric" maxLength={10} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${editableFieldClass(isSelectedAddressLocked)}`} />
                  <p className="mt-1 text-xs text-gray-400">Lütfen telefon numaranızı başında 0 olmadan girin.</p>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">İl</label>
                  <select disabled={isSelectedAddressLocked} value={deliveryForm.cityCode} onChange={e => {
                    const city = turkeyCities.find(item => item.code === e.target.value)
                    markManualAddressEdit()
                    setDeliveryForm(f => ({ ...f, cityCode: e.target.value, city: city?.name ?? '', district: '', neighborhood: '', fullAddress: '' }))
                  }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${editableFieldClass(isSelectedAddressLocked)}`}>
                    <option value="">Seçiniz</option>
                    {turkeyCities.map(city => <option key={city.code} value={city.code}>{city.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">İlçe</label>
                  <select disabled={isSelectedAddressLocked || !deliveryForm.cityCode} value={deliveryForm.district} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, district: e.target.value, neighborhood: '', fullAddress: '' })) }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${(isSelectedAddressLocked || !deliveryForm.cityCode) ? 'cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-900'}`}>
                    <option value="">İlçe seçin</option>
                    {districtOptions.map(district => <option key={district} value={district}>{district}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-semibold text-gray-700">Köy / Mahalle</label>
                  <select disabled={isSelectedAddressLocked || !deliveryForm.district} value={deliveryForm.neighborhood} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, neighborhood: e.target.value, fullAddress: '' })) }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${(isSelectedAddressLocked || !deliveryForm.district) ? 'cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-900'}`}>
                    <option value="">Köy / mahalle seçin</option>
                    {neighborhoodOptions.map(neighborhood => <option key={neighborhood} value={neighborhood}>{neighborhood}</option>)}
                  </select>
                </div>
                <div className="md:col-span-2"><label className="text-sm font-semibold text-gray-700">Adres</label><textarea disabled={isSelectedAddressLocked || !deliveryForm.neighborhood} rows={3} value={deliveryForm.fullAddress} onChange={e => { markManualAddressEdit(); setDeliveryForm(f => ({ ...f, fullAddress: e.target.value })) }} className={`mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none ${(isSelectedAddressLocked || !deliveryForm.neighborhood) ? 'cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-white text-gray-900'}`} /></div>
              </div>
              {editingSelectedAddress && selectedAddress && canManageSelectedAddress ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button onClick={saveCurrentAddress} className={btnSecondary}>Adresi Kaydet</button>
                </div>
              ) : selectedAddress && canManageSelectedAddress ? (
                <div className="mt-4 flex flex-wrap gap-3">
                  <button onClick={() => { setEditingSelectedAddress(true); setDeliveryForm(f => ({ ...f, neighborhood: '', fullAddress: '' })) }} className={btnSecondary}>Kayıtlı Adresi Düzenle</button>
                  <button onClick={() => setDeleteAddressId(selectedAddress.id)} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-5 py-3 text-sm font-semibold text-red-500 transition-all duration-200 hover:bg-red-100 active:scale-[0.98]">Kayıtlı Adresi Sil</button>
                </div>
              ) : hasAutoship ? (
                <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm font-semibold text-blue-700">
                  Otomatik Gönderim seçili siparişlerde adres sistem tarafından otomatik olarak kaydedilir.
                </div>
              ) : (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
                    <input type="checkbox" checked={saveAddress} onChange={e => setSaveAddress(e.target.checked)} className="rounded border-gray-300 text-blue-600" />
                    Adresi sisteme kaydetmek istiyorum
                  </label>
                </div>
              )}
              {deliveryErrors.length > 0 && (
                <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {deliveryErrors.map(error => <p key={error}>{error}</p>)}
                </div>
              )}
              <button onClick={continueToPayment} className={`${btnPrimary} mt-6`}>Devam Et <ArrowRight className="h-4 w-4" /></button>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900">Ödeme Bilgileri ve Sipariş Onayı</h2>
              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,560px)_minmax(320px,1fr)] lg:items-start">
                <section>
                  <div className="flex items-center gap-2 text-sm font-bold text-gray-800">
                    <CreditCard className="h-4 w-4 text-blue-600" /> iyzico ile Güvenli Ödeme
                  </div>
                  <IyzicoCheckoutForm {...iyzicoCheckout} onRetry={initializeIyzicoCheckout} />
                  {hasAutoship && <p className="mt-3 text-xs leading-5 text-blue-600"><Shield className="mr-1 inline h-3 w-3" /> Kartınız otomatik gönderim için iyzico tarafında güvenli şekilde saklanacaktır. Gerçek kart numarası sistemimizde tutulmaz.</p>}
                </section>

                <aside className="rounded-2xl border border-gray-100 bg-slate-50 p-4 shadow-sm md:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-base font-extrabold text-gray-900">Sipariş Özeti</h3>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-gray-500 shadow-sm">{items.length} ürün</span>
                  </div>

                  {onetimeItems.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-bold text-gray-700">Tek Seferlik Ürünler</h4>
                      <div className="mt-2 space-y-2">{onetimeItems.map(i => { const p = getP(i.productId); return p ? <div key={i.id} className="rounded-xl border border-gray-100 bg-white p-3 text-sm"><div className="flex items-start justify-between gap-3"><span className="font-semibold text-gray-700">{p.name} × {i.quantity}</span><span className="whitespace-nowrap font-bold text-gray-900">{formatCurrency(p.price * i.quantity)}</span></div></div> : null })}</div>
                    </div>
                  )}

                  {autoshipItems.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-bold text-blue-700"><RefreshCw className="mr-1 inline h-4 w-4" /> Abonelikli Ürünler</h4>
                      <div className="mt-2 space-y-2">{autoshipItems.map(i => { const p = getP(i.productId); if (!p) return null; const dp = calculateAutoshipPrice(p); return <div key={i.id} className="rounded-xl border border-blue-100 bg-white p-3 text-sm"><div className="flex items-start justify-between gap-3"><div><span className="font-semibold text-gray-700">{p.name} × {i.quantity}</span><p className="mt-1 text-xs text-blue-600">%{p.autoshipDiscountPercent} indirim · Her ay</p></div><div className="text-right"><p className="text-xs text-gray-400 line-through">{formatCurrency(p.price * i.quantity)}</p><p className="whitespace-nowrap font-bold text-blue-700">{formatCurrency(dp * i.quantity)}</p></div></div></div> })}</div>
                    </div>
                  )}

                  <div className="mt-5 space-y-2 rounded-2xl bg-white p-4 text-sm">
                    <div className="flex justify-between gap-4"><span className="text-gray-500">Ara Toplam</span><span className="font-semibold text-gray-900">{formatCurrency(calculateCartSubtotal(items, getP))}</span></div>
                    {calculateDiscountTotal(items, getP) > 0 && <div className="flex justify-between gap-4 text-emerald-600"><span>İndirim</span><span className="font-semibold">-{formatCurrency(calculateDiscountTotal(items, getP))}</span></div>}
                    <div className="flex justify-between gap-4"><span className="text-gray-500">Kargo</span><span className="font-semibold text-gray-900">{calculateShippingTotal(items, getP) === 0 ? 'Ücretsiz' : formatCurrency(calculateShippingTotal(items, getP))}</span></div>
                    <div className="mt-3 flex items-end justify-between gap-4 border-t border-gray-200 pt-3">
                      <span className="text-base font-extrabold text-gray-900">Genel Toplam</span>
                      <span className="text-2xl font-black text-blue-700">{formatCurrency(calculateGrandTotal(items, getP))}</span>
                    </div>
                  </div>

                  {hasAutoship && (
                    <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50 p-4">
                      <h4 className="font-bold text-blue-800"><Shield className="mr-1 inline h-4 w-4" /> Otomatik gönderim onayı</h4>
                      <p className="mt-2 text-sm leading-6 text-blue-700">İlk ödeme bugün alınır. Sonraki aylarda aynı gün kayıtlı kartınızdan otomatik ödeme alınır.</p>
                      <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-blue-900">
                        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} className="rounded border-blue-300 text-blue-600" />
                        Otomatik gönderim koşullarını okudum ve onaylıyorum
                      </label>
                    </div>
                  )}

                  <div className="mt-4 space-y-2 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-xs font-semibold text-emerald-700">
                    <p><Shield className="mr-1 inline h-3.5 w-3.5" /> Kart bilgileriniz iyzico güvencesiyle işlenir.</p>
                    <p><CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Kart numarası ve CVV sistemimizde saklanmaz.</p>
                    <p><PackageCheck className="mr-1 inline h-3.5 w-3.5" /> Ödeme sonrası siparişiniz hazırlanır.</p>
                  </div>
                </aside>
              </div>

              <div className="mt-6 flex gap-3">
                <button onClick={() => setStep(1)} className={btnSecondary}>Geri</button>
                {iyzicoCheckout.status === 'ready' ? (
                  <div className="inline-flex items-center justify-center rounded-xl bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700">
                    Ödeme işlemini yukarıdaki iyzico formundan tamamlayın
                  </div>
                ) : (
                  <button onClick={handleCheckout} disabled={processing || iyzicoCheckout.status === 'loading' || (hasAutoship && !consent)} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
                    {processing ? <><RefreshCw className="h-4 w-4 animate-spin" /> İşleniyor...</> : <><CreditCard className="h-4 w-4" /> iyzico ile Ödemeyi Tamamla</>}
                  </button>
                )}
              </div>
              {paymentErrors.length > 0 && (
                <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {paymentErrors.map(error => <p key={error}>{error}</p>)}
                </div>
              )}
            </div>
          )}
        </div>
        {deleteAddressId && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
            <div className={`${card} w-full max-w-md p-6`}>
              <h3 className="text-lg font-bold text-gray-900">Kayıtlı adres silinsin mi?</h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">Bu adres kayıtlı adreslerinizden silinecek. Devam etmek istediğinize emin misiniz?</p>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setDeleteAddressId(null)} className={btnSecondary}>Vazgeç</button>
                <button onClick={confirmDeleteAddress} className="inline-flex items-center justify-center rounded-xl bg-red-50 px-5 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100">Eminim, Sil</button>
              </div>
            </div>
          </div>
        )}
        {confirmSaveAddressEdit && (
          <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
            <div className={`${card} w-full max-w-md p-6`}>
              <h3 className="text-lg font-bold text-gray-900">Adres değişiklikleri kaydedilsin mi?</h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">Kayıtlı adres bilgileriniz bu yeni bilgilerle güncellenecek.</p>
              <div className="mt-6 flex justify-end gap-3">
                <button onClick={() => setConfirmSaveAddressEdit(false)} className={btnSecondary}>Vazgeç</button>
                <button onClick={confirmSaveEditedAddress} className={btnPrimary}>Evet, Eminim</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  )
}

// ─── Order Success Page ───
function OrderSuccessPage() {
  const location = useLocation()
  const orderNumber = (location.state as { orderNumber?: string } | null)?.orderNumber ?? localStorage.getItem('lastOrderNumber') ?? '#SIPARIS'

  return (
    <PublicLayout>
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className={`${card} w-full max-w-xl p-8 text-center md:p-10`}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100"><CheckCircle2 className="h-8 w-8 text-emerald-600" /></div>
          <p className="mt-6 text-sm font-semibold uppercase tracking-wide text-emerald-600">Sipariş Numaranız</p>
          <h1 className="mt-2 break-words text-4xl font-black text-gray-900 md:text-5xl">{orderNumber}</h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-7 text-gray-600">{orderNumber} numaralı siparişiniz onaylanmıştır. En kısa sürede gönderimi sağlanacaktır.</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/" className={btnSecondary}>Anasayfaya Dön</Link>
            <Link to="/hesabim/siparislerim" className={btnPrimary}>Siparişlerimi Görüntüle</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

function PaymentSuccessPage() {
  const [params] = useSearchParams()
  const orderNumber = params.get('orderNumber')
  const orderId = params.get('orderId')
  const [resolvedOrderNumber, setResolvedOrderNumber] = useState<string | null>(null)
  const fallbackOrderNumber = localStorage.getItem('lastOrderNumber')
  useEffect(() => {
    if (orderNumber || !orderId) return
    let ignore = false
    api.get('/orders/my')
      .then(({ data }) => {
        if (ignore || !Array.isArray(data)) return
        const order = data.find((item: { id?: string }) => item.id === orderId) as { orderNumber?: string } | undefined
        if (order?.orderNumber) setResolvedOrderNumber(order.orderNumber)
      })
      .catch(() => undefined)
    return () => { ignore = true }
  }, [orderId, orderNumber])
  const displayId = orderNumber
    ? normalizeOrderNumber(orderNumber)
    : resolvedOrderNumber
      ? normalizeOrderNumber(resolvedOrderNumber)
    : fallbackOrderNumber
      ? normalizeOrderNumber(fallbackOrderNumber)
      : '-'

  return (
    <PublicLayout>
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-8">
        <div className={`${card} w-full max-w-xl p-8 text-center md:p-10`}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100"><CheckCircle2 className="h-8 w-8 text-emerald-600" /></div>
          <h1 className="mt-5 text-3xl font-extrabold text-gray-900">Ödemeniz başarıyla tamamlandı.</h1>
          <p className="mt-3 text-gray-500">Siparişiniz onaylandı. Sipariş numaranız:</p>
          <p className="mt-3 break-words rounded-2xl bg-gray-50 px-4 py-3 text-lg font-black text-gray-900">{displayId}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/hesabim/siparislerim" className={btnPrimary}>Siparişlerime Git</Link>
            <Link to="/urunler" className={btnSecondary}>Mağazaya Dön</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

function PaymentFailedPage() {
  const [params] = useSearchParams()
  const message = params.get('message')
  const isDev = import.meta.env.DEV

  return (
    <PublicLayout>
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-8">
        <div className={`${card} w-full max-w-xl p-8 text-center md:p-10`}>
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100"><X className="h-8 w-8 text-red-600" /></div>
          <h1 className="mt-5 text-3xl font-extrabold text-gray-900">Ödeme tamamlanamadı.</h1>
          <p className="mt-3 text-gray-500">Ödeme tamamlanamadı. Lütfen tekrar deneyin.</p>
          {isDev && message && <p className="mt-3 rounded-xl bg-gray-50 p-3 text-left text-xs text-gray-500">Debug: {message}</p>}
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/odeme" className={btnPrimary}>Tekrar Dene</Link>
            <Link to="/sepet" className={btnSecondary}>Sepete Dön</Link>
          </div>
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Autoship Info Page ───
function AutoshipInfoPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="text-center"><h1 className="text-4xl font-extrabold text-gray-900">Otomatik Gönderim Nasıl Çalışır?</h1><p className="mt-4 text-lg text-gray-500">Normal alışveriş yaparsınız, istediğiniz ürünleri otomatik gönderime bağlarsınız.</p></div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {[
            ['Normal Ürün Satışı', 'Bu sistem abonelik paketi satmaz. Normal bir mağaza gibi ürünleri listeler, kullanıcı sepete ekler.'],
            ['Sepette Seçim', 'Kullanıcı her ürün için sepette "Tek Seferlik Al" veya "Otomatik Gönderimle Al" seçeneğini belirler.'],
            ['Otomatik İndirim', 'Otomatik gönderim seçildiğinde admin tarafından belirlenen ürün bazlı indirim otomatik uygulanır.'],
            ['İlk Ödeme', 'İlk ödeme hemen alınır. Kart bilgisi ödeme sağlayıcısında token olarak güvenli saklanır.'],
            ['Aylık Otomatik Ödeme', 'Her ay aynı gün kayıtlı karttan otomatik ödeme alınır. Başarılı olursa yeni sipariş oluşur.'],
            ['Tam Kontrol', 'Kullanıcı istediği zaman duraklatabilir, erteleyebilir veya tamamen iptal edebilir.'],
          ].map(([t, d]) => (
            <div key={String(t)} className={`${card} p-6`}>
              <h3 className="font-bold text-gray-900">{String(t)}</h3>
              <p className="mt-2 text-sm leading-6 text-gray-500">{String(d)}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Help Page ───
function HelpPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-extrabold text-gray-900">Yardım / SSS</h1>
        <div className="mt-8 grid gap-3">
          {[
            ['Sipariş nasıl veririm?', 'Ürünleri seçip sepete ekleyin. Sepette ödeme adımlarını tamamlayın.'],
            ['Otomatik gönderimi nasıl iptal ederim?', 'Hesabım → Otomatik Gönderimlerim sayfasından iptal edebilirsiniz.'],
            ['Kargo ne zaman gelir?', 'Siparişiniz ödeme sonrası 1-3 iş günü içinde kargoya verilir.'],
            ['Kart bilgilerim güvenli mi?', 'Kart bilgileri ödeme sağlayıcısında (iyzico/Stripe) token olarak saklanır. Düz metin kart bilgisi saklanmaz.'],
            ['Ödeme başarısız olursa?', 'Bildirim alırsınız. Kart bilgilerinizi güncelleyebilir veya farklı kart kullanabilirsiniz.'],
          ].map(([q, a]) => (
            <details key={String(q)} className={`${card} group p-5`}>
              <summary className="flex cursor-pointer items-center justify-between font-semibold text-gray-900">{String(q)}<ChevronDown className="h-4 w-4 text-gray-400 transition group-open:rotate-180" /></summary>
              <p className="mt-3 text-sm leading-6 text-gray-500">{String(a)}</p>
            </details>
          ))}
        </div>
      </div>
    </PublicLayout>
  )
}

function AboutPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-extrabold text-gray-900">Hakkımızda</h1>
        <div className={`${card} mt-6 p-6`}>
          <p className="leading-7 text-gray-600">Mağaza, tek seferlik alışveriş ve otomatik gönderim seçeneklerini bir araya getiren modern bir e-ticaret deneyimi sunar.</p>
        </div>
      </div>
    </PublicLayout>
  )
}

function SupportPage() {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-extrabold text-gray-900">Yardım & Destek</h1>
        <div className={`${card} mt-6 p-6`}>
          <p className="leading-7 text-gray-600">Sipariş, ödeme, kargo ve otomatik gönderim konularında destek almak için yardım başlıklarını inceleyebilirsiniz.</p>
          <Link to="/yardim" className={`${btnPrimary} mt-5`}>SSS Sayfasına Git</Link>
        </div>
      </div>
    </PublicLayout>
  )
}

// ─── Auth Pages ───
function LoginPage() {
  const login = useUserStore(s => s.login)
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      if (await login(email, pw)) {
        const from = (location.state as { from?: { pathname?: string } })?.from?.pathname ?? '/'
        navigate(from, { replace: true })
      } else {
        setError('E-posta veya şifre hatalı.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicLayout>
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <div className={`${card} w-full max-w-md p-8`}>
          <h1 className="text-2xl font-extrabold text-gray-900">Giriş Yap</h1>
          <p className="mt-2 text-sm text-gray-500">Demo: admin@site.com / admin123 veya ahmet@example.com / 123456</p>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div><label className="text-sm font-semibold text-gray-700">E-posta</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
            <div><label className="text-sm font-semibold text-gray-700">Şifre</label><input type="password" value={pw} onChange={e => setPw(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            <button disabled={submitting} className={`${btnPrimary} w-full disabled:cursor-not-allowed disabled:opacity-70`}>{submitting ? 'Giriş yapılıyor...' : 'Giriş Yap'}</button>
          </form>
          <p className="mt-4 text-center text-sm text-gray-500">Hesabınız yok mu? <Link to="/kayit" className="font-semibold text-blue-600 hover:text-blue-700">Kayıt Ol</Link></p>
        </div>
      </div>
    </PublicLayout>
  )
}

function RegisterPage() {
  const requestRegistration = useUserStore(s => s.requestRegistration)
  const completeRegistration = useUserStore(s => s.completeRegistration)
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [step, setStep] = useState<'form' | 'code'>('form')
  const [submitting, setSubmitting] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [code, setCode] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')
    setSubmitting(true)
    try {
      if (step === 'form') {
        await requestRegistration(name, email, pw)
        setStep('code')
        setInfo('Doğrulama kodu e-posta adresinize gönderildi.')
        return
      }

      if (await completeRegistration(email, code)) {
        navigate('/')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kayıt işlemi tamamlanamadı.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PublicLayout>
      <div className="flex min-h-[80vh] items-center justify-center px-4">
        <div className={`${card} w-full max-w-md p-8`}>
          <h1 className="text-2xl font-extrabold text-gray-900">{step === 'form' ? 'Kayıt Ol' : 'E-postanı Doğrula'}</h1>
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {step === 'form' ? (
              <>
                <div><label className="text-sm font-semibold text-gray-700">Ad Soyad</label><input value={name} onChange={e => setName(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
                <div><label className="text-sm font-semibold text-gray-700">E-posta</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
                <div><label className="text-sm font-semibold text-gray-700">Şifre</label><input type="password" value={pw} onChange={e => setPw(e.target.value)} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
              </>
            ) : (
              <>
                <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">{email}</p>
                <p className="text-sm text-gray-500">Kod gelmediyse spam kutusunu kontrol ediniz.</p>
                <div><label className="text-sm font-semibold text-gray-700">Doğrulama Kodu</label><input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} required className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-center text-lg font-bold tracking-[0.35em] focus:border-blue-500 focus:outline-none" /></div>
              </>
            )}
            {info && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{info}</p>}
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
            <button disabled={submitting || (step === 'code' && code.length !== 6)} className={`${btnPrimary} w-full disabled:cursor-not-allowed disabled:opacity-70`}>{submitting ? 'İşleniyor...' : step === 'form' ? 'Kod Gönder' : 'Kayıt Ol'}</button>
          </form>
          {step === 'code' && <button onClick={() => { setStep('form'); setError(''); setInfo('') }} className="mt-3 w-full rounded-xl px-4 py-2 text-sm font-semibold text-gray-500 transition hover:bg-gray-50">E-postayı değiştir</button>}
          <p className="mt-4 text-center text-sm text-gray-500">Zaten hesabınız var mı? <Link to="/giris" className="font-semibold text-blue-600 hover:text-blue-700">Giriş Yap</Link></p>
        </div>
      </div>
    </PublicLayout>
  )
}

// ═══════════════════════════════════════════════
// CUSTOMER PANEL
// ═══════════════════════════════════════════════

function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = useUserStore(s => s.currentUser)
  const logout = useUserStore(s => s.logout)
  const unread = useAutoshipStore(s => s.notifications.filter(n => n.userId === user?.id && !n.isRead).length)
  const links: Array<[string, string, LucideIcon]> = [
    ['Genel Bakış', '/hesabim', LayoutDashboard],
    ['Siparişlerim', '/hesabim/siparislerim', ListOrdered],
    ['Otomatik Gönderimlerim', '/hesabim/otomatik-gonderimlerim', RefreshCw],
    ['Adreslerim', '/hesabim/adreslerim', MapPin],
    ['Kartlarım', '/hesabim/kartlarim', CreditCard],
    ['Bildirimlerim', '/hesabim/bildirimlerim', Bell],
    ['Ayarlar', '/hesabim/ayarlar', Settings],
    ['İndirim Kuponları', '/hesabim/kuponlar', BadgePercent],
  ]
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-[#fafbfc]">
      <aside className="hidden w-64 shrink-0 border-r border-gray-100 bg-white p-5 md:block">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold"><Box className={`h-5 w-5 ${accentText}`} /> Hesabım</Link>
        <nav className="mt-8 space-y-1">
          {links.map(([label, path, Icon]) => (
            <Link key={path} to={path} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${location.pathname === path ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
              <Icon className="h-4 w-4" />
              {label}
              {label === 'Bildirimlerim' && unread > 0 && <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{unread}</span>}
            </Link>
          ))}
        </nav>
        <button onClick={logout} className="mt-8 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50"><LogOut className="h-4 w-4" /> Çıkış Yap</button>
      </aside>
      <main className="flex-1">
        <header className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3 md:px-8">
          <span className="font-semibold text-gray-900">{user?.fullName}</span>
          <Link to="/" className={`${btnSecondary} !py-2 !text-xs`}><HomeIcon className="h-3.5 w-3.5" /> Mağazaya Dön</Link>
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}

function AccountDashboard() {
  const user = useUserStore(s => s.currentUser)!
  const { subscriptions, orders } = useAutoshipStore()
  const savedAddresses = useAddressStore(s => s.getAddresses(user.id))
  const mySubs = subscriptions.filter(s => s.userId === user.id)
  const myOrders = orders.filter(o => o.userId === user.id)
  const myAddressCount = mockAddresses.filter(a => a.userId === user.id).length + savedAddresses.length

  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Genel Bakış</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={RefreshCw} label="Aktif Otomatik Gönderim" value={mySubs.filter(s => s.status === 'ACTIVE').length} color="blue" />
        <StatCard icon={Package} label="Toplam Sipariş" value={myOrders.length} color="violet" />
        <StatCard icon={MapPin} label="Kayıtlı Adres" value={myAddressCount} color="emerald" />
        <StatCard icon={CreditCard} label="Kayıtlı Kart" value={mockPaymentMethods.filter(m => m.userId === user.id).length} color="amber" />
      </div>
    </AccountLayout>
  )
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Package; label: string; value: number | string; color: string }) {
  const colors: Record<string, string> = { blue: 'from-blue-50 to-indigo-50 text-blue-600', violet: 'from-violet-50 to-purple-50 text-violet-600', emerald: 'from-emerald-50 to-teal-50 text-emerald-600', amber: 'from-amber-50 to-orange-50 text-amber-600', red: 'from-red-50 to-rose-50 text-red-600', cyan: 'from-cyan-50 to-sky-50 text-cyan-600' }
  return (
    <div className={`${card} bg-gradient-to-br ${colors[color] ?? colors.blue} p-5`}>
      <Icon className="h-6 w-6" />
      <p className="mt-3 text-sm font-medium text-gray-600">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-gray-900">{value}</p>
    </div>
  )
}

function AccountOrders() {
  const user = useUserStore(s => s.currentUser)!
  const localOrders = useAutoshipStore(s => s.orders.filter(o => o.userId === user.id))
  const [backendOrders, setBackendOrders] = useState<AccountOrderRow[]>([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [ordersError, setOrdersError] = useState('')
  useEffect(() => {
    let ignore = false
    setLoadingOrders(true)
    setOrdersError('')
    api.get('/orders/my')
      .then(({ data }) => {
        if (ignore) return
        const rows = Array.isArray(data) ? data : []
        setBackendOrders(rows.map(mapBackendOrder))
      })
      .catch(() => {
        if (!ignore) setOrdersError('Siparişler şu anda sunucudan alınamadı. Yerel kayıtlar gösteriliyor.')
      })
      .finally(() => {
        if (!ignore) setLoadingOrders(false)
      })
    return () => { ignore = true }
  }, [user.id])
  const localRows = localOrders.map(order => ({
    id: order.id,
    orderNumber: normalizeOrderNumber(order.orderNumber),
    orderType: order.orderType,
    createdAt: order.createdAt,
    grandTotal: order.grandTotal,
    orderStatus: order.orderStatus,
  }))
  const orders = mergeAccountOrders(backendOrders, localRows)
  const orderTypeLabel = (t: string) => t === 'ONE_TIME' ? 'Tek Seferlik' : t === 'AUTOSHIP_INITIAL' ? 'Oto. Gönderim (İlk)' : 'Oto. Gönderim (Yenileme)'
  const statusLabel = (s: string) => ({ '0': 'Ödeme Bekliyor', PendingPayment: 'Ödeme Bekliyor', PAYMENT_PENDING: 'Ödeme Bekliyor', '1': 'Ödeme Alındı', Paid: 'Ödeme Alındı', PAID: 'Ödeme Alındı', '2': 'Hazırlanıyor', Preparing: 'Hazırlanıyor', PREPARING: 'Hazırlanıyor', '3': 'Kargoda', Shipped: 'Kargoda', SHIPPED: 'Kargoda', '4': 'Teslim Edildi', Delivered: 'Teslim Edildi', DELIVERED: 'Teslim Edildi', '5': 'İptal', Cancelled: 'İptal', CANCELLED: 'İptal', '6': 'İade', Refunded: 'İade', RETURNED: 'İade' }[s] ?? s)
  const statusColor = (s: string) => ({ '1': 'bg-emerald-100 text-emerald-700', Paid: 'bg-emerald-100 text-emerald-700', PAID: 'bg-emerald-100 text-emerald-700', '2': 'bg-blue-100 text-blue-700', Preparing: 'bg-blue-100 text-blue-700', PREPARING: 'bg-blue-100 text-blue-700', '3': 'bg-violet-100 text-violet-700', Shipped: 'bg-violet-100 text-violet-700', SHIPPED: 'bg-violet-100 text-violet-700', '4': 'bg-gray-100 text-gray-700', Delivered: 'bg-gray-100 text-gray-700', DELIVERED: 'bg-gray-100 text-gray-700', '5': 'bg-red-100 text-red-700', Cancelled: 'bg-red-100 text-red-700', CANCELLED: 'bg-red-100 text-red-700' }[s] ?? 'bg-gray-100 text-gray-600')

  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Siparişlerim</h1>
      {ordersError && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-700">{ordersError}</p>}
      {loadingOrders && <div className={`${card} mt-6 p-8 text-center text-sm font-semibold text-gray-500`}>Siparişler yükleniyor...</div>}
      {!loadingOrders && orders.length === 0 ? <div className={`${card} mt-6 flex flex-col items-center p-12 text-center`}><Package className="h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Henüz sipariş yok</p></div> : !loadingOrders && (
        <div className={`${card} mt-6 overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Sipariş No</th><th className="p-4">Tür</th><th className="p-4">Tarih</th><th className="p-4">Tutar</th><th className="p-4">Durum</th></tr></thead>
              <tbody>{orders.map(o => (
                <tr key={o.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                  <td className="p-4 font-bold">{o.orderNumber}</td>
                  <td className="p-4"><span className={`${badge} ${o.orderType === 'ONE_TIME' ? 'bg-gray-100 text-gray-700' : 'bg-blue-100 text-blue-700'}`}>{orderTypeLabel(o.orderType)}</span></td>
                  <td className="p-4 text-gray-500">{formatDateShort(o.createdAt)}</td>
                  <td className="p-4 font-bold">{formatCurrency(o.grandTotal)}</td>
                  <td className="p-4"><span className={`${badge} ${statusColor(o.orderStatus)}`}>{statusLabel(o.orderStatus)}</span></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </AccountLayout>
  )
}

function mapBackendOrder(order: {
  id: string
  orderNumber: string
  status: string | number
  total: number
  createdAt: string
  items?: Array<{ productName?: string | null }>
}): AccountOrderRow {
  return {
    id: order.id,
    orderNumber: normalizeOrderNumber(order.orderNumber),
    orderType: order.items?.some(item => (item.productName ?? '').toLocaleLowerCase('tr').includes('otomatik')) ? 'AUTOSHIP_INITIAL' : 'ONE_TIME',
    createdAt: order.createdAt,
    grandTotal: Number(order.total) || 0,
    orderStatus: String(order.status),
  }
}

function mergeAccountOrders(primary: AccountOrderRow[], fallback: AccountOrderRow[]) {
  const seen = new Set<string>()
  return [...primary, ...fallback]
    .filter(order => {
      const key = order.id || order.orderNumber
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}

function normalizeOrderNumber(orderNumber: string) {
  if (/^#\d{11}$/.test(orderNumber)) return orderNumber
  const digits = orderNumber.replace(/\D/g, '').slice(-11).padStart(11, '0')
  return `#${digits}`
}

function AccountAutoships() {
  const user = useUserStore(s => s.currentUser)!
  const { subscriptions, pauseSubscription, resumeSubscription, cancelSubscription, skipNextShipment } = useAutoshipStore()
  const mySubs = subscriptions.filter(s => s.userId === user.id)
  const [modal, setModal] = useState<{ type: 'pause' | 'cancel' | 'skip'; id: string } | null>(null)

  const statusLabel = (s: string) => ({ ACTIVE: 'Aktif', PAUSED: 'Duraklatıldı', CANCELLED: 'İptal Edildi', PAYMENT_FAILED: 'Ödeme Başarısız', PAYMENT_PENDING: 'Ödeme Bekliyor' }[s] ?? s)
  const statusColor = (s: string) => ({ ACTIVE: 'bg-emerald-100 text-emerald-700', PAUSED: 'bg-amber-100 text-amber-700', CANCELLED: 'bg-gray-200 text-gray-600', PAYMENT_FAILED: 'bg-red-100 text-red-700', PAYMENT_PENDING: 'bg-blue-100 text-blue-700' }[s] ?? 'bg-gray-100 text-gray-600')

  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Otomatik Gönderimlerim</h1>
      {mySubs.length === 0 ? <div className={`${card} mt-6 flex flex-col items-center p-12 text-center`}><RefreshCw className="h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Aktif otomatik gönderiminiz yok</p><Link to="/urunler" className={`${btnPrimary} mt-4`}>Ürünleri Keşfet</Link></div> : (
        <div className="mt-6 space-y-4">
          {mySubs.map(sub => {
            const product = getProductById(sub.productId)
            const pm = mockPaymentMethods.find(m => m.id === sub.savedPaymentMethodId)
            const addr = mockAddresses.find(a => a.id === sub.shippingAddressId)
            return (
              <div key={sub.id} className={`${card} p-5`}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start">
                  <img src={product?.imageUrl} alt={product?.name} className="h-20 w-20 rounded-xl object-cover" />
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-gray-900">{product?.name}</h3>
                        <p className="text-sm text-gray-500">Adet: {sub.quantity} · {formatCurrency(sub.discountedPrice)}/ay</p>
                      </div>
                      <span className={`${badge} ${statusColor(sub.status)}`}>{statusLabel(sub.status)}</span>
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-gray-500 sm:grid-cols-2 lg:grid-cols-4">
                      <div><span className="font-semibold text-gray-700">Normal Fiyat:</span> {formatCurrency(sub.originalPrice)}</div>
                      <div><span className="font-semibold text-gray-700">İndirim:</span> %{sub.discountPercent}</div>
                      <div><span className="font-semibold text-gray-700">Son Ödeme:</span> {sub.lastBillingDate ? formatDateShort(sub.lastBillingDate) : '-'}</div>
                      <div><span className="font-semibold text-gray-700">Sonraki Ödeme:</span> {formatDateShort(sub.nextBillingDate)}</div>
                      <div><span className="font-semibold text-gray-700">Sonraki Kargo:</span> {formatDateShort(sub.nextShipmentDate)}</div>
                      <div><span className="font-semibold text-gray-700">Kart:</span> •••• {pm?.cardLast4 ?? '????'}</div>
                      <div className="sm:col-span-2"><span className="font-semibold text-gray-700">Adres:</span> {addr?.title ?? '-'} — {addr?.fullAddress ?? '-'}</div>
                    </div>
                    {/* Aksiyonlar */}
                    {sub.status !== 'CANCELLED' && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {sub.status === 'ACTIVE' && <button onClick={() => setModal({ type: 'pause', id: sub.id })} className={btnSecondary + ' !py-1.5 !px-3 !text-xs'}><Pause className="h-3 w-3" /> Duraklat</button>}
                        {sub.status === 'PAUSED' && <button onClick={() => resumeSubscription(sub.id)} className={btnPrimary + ' !py-1.5 !px-3 !text-xs'}><Play className="h-3 w-3" /> Devam Ettir</button>}
                        {sub.status === 'ACTIVE' && <button onClick={() => setModal({ type: 'skip', id: sub.id })} className={btnSecondary + ' !py-1.5 !px-3 !text-xs'}><Calendar className="h-3 w-3" /> Ertele</button>}
                        <button onClick={() => setModal({ type: 'cancel', id: sub.id })} className={btnDanger + ' !py-1.5 !px-3 !text-xs'}><X className="h-3 w-3" /> İptal Et</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={() => setModal(null)}>
          <div className={`${card} mx-4 max-w-md p-6`} onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-gray-900">{modal.type === 'pause' ? 'Otomatik Gönderimi Duraklat' : modal.type === 'cancel' ? 'Otomatik Gönderimi İptal Et' : 'Sonraki Gönderimi Ertele'}</h3>
            <p className="mt-3 text-sm text-gray-600">
              {modal.type === 'pause' ? 'Bu otomatik gönderimi duraklatırsanız sonraki ödeme alınmaz. İstediğiniz zaman tekrar aktif edebilirsiniz.' : modal.type === 'cancel' ? 'Otomatik gönderimi iptal etmek istediğinize emin misiniz? Bu işlem sonrası gelecek aylarda otomatik ödeme alınmaz ve ürün gönderilmez.' : 'Sonraki gönderim bir ay ertelenecektir.'}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setModal(null)} className={btnSecondary}>Vazgeç</button>
              <button onClick={() => { if (modal.type === 'pause') pauseSubscription(modal.id); else if (modal.type === 'cancel') cancelSubscription(modal.id); else skipNextShipment(modal.id); setModal(null) }} className={modal.type === 'cancel' ? btnDanger : btnPrimary}>
                {modal.type === 'pause' ? 'Duraklat' : modal.type === 'cancel' ? 'İptal Et' : 'Ertele'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AccountLayout>
  )
}

function AccountAddresses() {
  const user = useUserStore(s => s.currentUser)!
  const savedAddresses = useAddressStore(s => s.getAddresses(user.id))
  const addrs = [...mockAddresses.filter(a => a.userId === user.id), ...savedAddresses]
  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Adreslerim</h1>
      {addrs.length === 0 ? <div className={`${card} mt-6 p-12 text-center`}><MapPin className="mx-auto h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Kayıtlı adres yok</p></div> : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {addrs.map(a => (
            <div key={a.id} className={`${card} p-5`}>
              <div className="flex items-center justify-between"><h3 className="font-bold text-gray-900">{a.title}</h3>{a.isDefault && <span className={`${badge} bg-blue-100 text-blue-700`}>Varsayılan</span>}</div>
              <p className="mt-2 text-sm text-gray-600">{a.fullName} · {a.phone}</p>
              <p className="mt-1 text-sm text-gray-500">{a.fullAddress}, {a.district}/{a.city}</p>
            </div>
          ))}
        </div>
      )}
    </AccountLayout>
  )
}

function AccountCards() {
  const user = useUserStore(s => s.currentUser)!
  const cards = mockPaymentMethods.filter(m => m.userId === user.id)
  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Kayıtlı Kartlarım</h1>
      <p className="mt-2 text-sm text-gray-500">Gerçek kart verisi gösterilmez. Sadece son 4 hane ve marka bilgisi saklanır.</p>
      {cards.length === 0 ? <div className={`${card} mt-6 p-12 text-center`}><CreditCard className="mx-auto h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Kayıtlı kart yok</p></div> : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {cards.map(c => (
            <div key={c.id} className={`${card} p-5`}>
              <div className="flex items-center justify-between"><span className="font-bold text-gray-900">{c.cardBrand} •••• {c.cardLast4}</span>{c.isDefault && <span className={`${badge} bg-blue-100 text-blue-700`}>Varsayılan</span>}</div>
              <p className="mt-1 text-xs text-gray-400">Token: {c.paymentToken.slice(0, 20)}...</p>
            </div>
          ))}
        </div>
      )}
    </AccountLayout>
  )
}

function AccountNotifications() {
  const user = useUserStore(s => s.currentUser)!
  const { notifications, markNotificationRead } = useAutoshipStore()
  const mine = notifications.filter(n => n.userId === user.id)
  const typeIcon = (t: string) => ({ PAYMENT_SUCCESS: CheckCircle2, PAYMENT_FAILED: X, SHIPMENT_CREATED: Truck, AUTOSHIP_CANCELLED: X, AUTOSHIP_PAUSED: Pause, AUTOSHIP_REMINDER: Bell }[t] ?? Bell)
  const typeColor = (t: string) => ({ PAYMENT_SUCCESS: 'text-emerald-600 bg-emerald-50', PAYMENT_FAILED: 'text-red-600 bg-red-50', SHIPMENT_CREATED: 'text-violet-600 bg-violet-50', AUTOSHIP_CANCELLED: 'text-gray-600 bg-gray-100', AUTOSHIP_PAUSED: 'text-amber-600 bg-amber-50', AUTOSHIP_REMINDER: 'text-blue-600 bg-blue-50' }[t] ?? 'text-gray-600 bg-gray-50')

  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Bildirimlerim</h1>
      {mine.length === 0 ? <div className={`${card} mt-6 p-12 text-center`}><Bell className="mx-auto h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Bildirim yok</p></div> : (
        <div className="mt-6 space-y-2">
          {mine.map(n => {
            const Icon = typeIcon(n.type)
            return (
              <div key={n.id} className={`${card} flex gap-4 p-4 ${!n.isRead ? 'border-l-4 border-l-blue-500' : ''}`} onClick={() => !n.isRead && markNotificationRead(n.id)}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeColor(n.type)}`}><Icon className="h-5 w-5" /></div>
                <div className="flex-1">
                  <div className="flex items-center justify-between"><h4 className="font-semibold text-gray-900">{n.title}</h4><span className="text-xs text-gray-400">{formatDateShort(n.createdAt)}</span></div>
                  <p className="mt-1 text-sm text-gray-500">{n.message}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </AccountLayout>
  )
}

function AccountSettings() {
  const user = useUserStore(s => s.currentUser)!
  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Ayarlar</h1>
      <div className={`${card} mt-6 p-6`}>
        <h2 className="font-bold text-gray-900">Hesap Bilgileri</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Ad Soyad</p>
            <p className="mt-1 font-semibold text-gray-900">{user.fullName}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">E-posta</p>
            <p className="mt-1 font-semibold text-gray-900">{user.email}</p>
          </div>
        </div>
      </div>
    </AccountLayout>
  )
}

function AccountCoupons() {
  return (
    <AccountLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">İndirim Kuponları</h1>
      <div className={`${card} mt-6 p-6`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600">Aktif Kupon</p>
            <h2 className="mt-1 text-xl font-extrabold text-gray-900">WELCOME10</h2>
            <p className="mt-1 text-sm text-gray-500">İlk alışverişlerde kullanılabilir örnek indirim kuponu.</p>
          </div>
          <span className={`${badge} bg-blue-100 text-blue-700`}>%10 indirim</span>
        </div>
      </div>
    </AccountLayout>
  )
}

// ═══════════════════════════════════════════════
// ADMIN PANEL
// ═══════════════════════════════════════════════

function AdminLayout({ children }: { children: React.ReactNode }) {
  const logout = useUserStore(s => s.logout)
  const links: Array<[string, string, LucideIcon]> = [
    ['Dashboard', '/admin', LayoutDashboard],
    ['Ürünler', '/admin/urunler', Package],
    ['Kategoriler', '/admin/kategoriler', ListOrdered],
    ['Siparişler', '/admin/siparisler', ShoppingBag],
    ['Otomatik Gönderimler', '/admin/otomatik-gonderimler', RefreshCw],
    ['Ödeme Denemeleri', '/admin/odemeler', CreditCard],
    ['Kargo', '/admin/kargo', Truck],
    ['Kullanıcılar', '/admin/kullanicilar', Users],
    ['Ayarlar', '/admin/ayarlar', Settings],
  ]
  const location = useLocation()

  return (
    <div className="flex min-h-screen bg-[#fafbfc]">
      <aside className="hidden w-64 shrink-0 border-r border-gray-100 bg-white p-5 md:block">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold"><Shield className="h-5 w-5 text-red-500" /> Admin Panel</Link>
        <nav className="mt-8 space-y-1">
          {links.map(([label, path, Icon]) => (
            <Link key={path} to={path} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${location.pathname === path ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}><Icon className="h-4 w-4" />{label}</Link>
          ))}
        </nav>
        <button onClick={logout} className="mt-8 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-red-500 hover:bg-red-50"><LogOut className="h-4 w-4" /> Çıkış Yap</button>
      </aside>
      <main className="flex-1">
        <header className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3 md:px-8">
          <span className="font-semibold text-gray-900">Admin Paneli</span>
          <Link to="/" className={`${btnSecondary} !py-2 !text-xs`}><HomeIcon className="h-3.5 w-3.5" /> Mağazaya Dön</Link>
        </header>
        <div className="p-4 md:p-8">{children}</div>
      </main>
    </div>
  )
}

function AdminDashboard() {
  const { subscriptions, orders, paymentAttempts, runDailyAutoshipPayments } = useAutoshipStore()
  const [cronResult, setCronResult] = useState<{ processed: number; successful: number; failed: number } | null>(null)

  const activeAutoships = subscriptions.filter(s => s.status === 'ACTIVE').length
  const totalOrders = orders.length
  const onetimeOrders = orders.filter(o => o.orderType === 'ONE_TIME').length
  const initialOrders = orders.filter(o => o.orderType === 'AUTOSHIP_INITIAL').length
  const renewalOrders = orders.filter(o => o.orderType === 'AUTOSHIP_RENEWAL').length
  const failedPayments = paymentAttempts.filter(p => p.status === 'FAILED').length
  const preparingOrders = orders.filter(o => o.orderStatus === 'PREPARING').length
  const totalAutoshipRevenue = orders.filter(o => o.orderType !== 'ONE_TIME').reduce((s, o) => s + o.grandTotal, 0)

  const runCron = () => {
    const result = runDailyAutoshipPayments()
    setCronResult(result)
  }

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold text-gray-900">Dashboard</h1>
        <button onClick={runCron} className={btnPrimary}><Zap className="h-4 w-4" /> Bugünün Otomatik Ödemelerini Çalıştır</button>
      </div>

      {cronResult && (
        <div className={`${card} mt-4 border-l-4 border-l-blue-500 bg-blue-50 p-4`}>
          <p className="font-semibold text-blue-800">Mock cron sonucu: {cronResult.processed} işlendi · {cronResult.successful} başarılı · {cronResult.failed} başarısız</p>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Package} label="Toplam Sipariş" value={totalOrders} color="blue" />
        <StatCard icon={ShoppingBag} label="Tek Seferlik" value={onetimeOrders} color="violet" />
        <StatCard icon={RefreshCw} label="Oto. İlk Sipariş" value={initialOrders} color="emerald" />
        <StatCard icon={RefreshCw} label="Oto. Yenileme" value={renewalOrders} color="cyan" />
        <StatCard icon={PackageCheck} label="Aktif Oto. Gönderim" value={activeAutoships} color="blue" />
        <StatCard icon={CreditCard} label="Oto. Gönderim Geliri" value={formatCurrency(totalAutoshipRevenue)} color="emerald" />
        <StatCard icon={X} label="Başarısız Ödeme" value={failedPayments} color="red" />
        <StatCard icon={Truck} label="Kargolanacak" value={preparingOrders} color="amber" />
      </div>
    </AdminLayout>
  )
}

function AdminProducts() {
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Ürün Yönetimi</h1>
      <div className={`${card} mt-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Ürün</th><th className="p-4">Kategori</th><th className="p-4">Fiyat</th><th className="p-4">Stok</th><th className="p-4">Oto. Gönderim</th><th className="p-4">İndirim</th><th className="p-4">Puan</th></tr></thead>
            <tbody>{mockProducts.map(p => (
              <tr key={p.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                <td className="p-4"><div className="flex items-center gap-3"><img src={p.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" /><div><p className="font-bold">{p.name}</p><p className="text-xs text-gray-400">{p.brandName}</p></div></div></td>
                <td className="p-4 text-gray-500">{mockCategories.find(c => c.id === p.categoryId)?.name}</td>
                <td className="p-4 font-bold">{formatCurrency(p.price)}</td>
                <td className="p-4">{p.stock}</td>
                <td className="p-4">{p.isAutoshipEligible ? <span className={`${badge} bg-emerald-100 text-emerald-700`}>Uygun</span> : <span className={`${badge} bg-gray-100 text-gray-500`}>Değil</span>}</td>
                <td className="p-4">{p.isAutoshipEligible ? `%${p.autoshipDiscountPercent}` : '-'}</td>
                <td className="p-4">{p.rating} ⭐</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function AdminCategories() {
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Kategori Yönetimi</h1>
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {mockCategories.map(c => (
          <div key={c.id} className={`${card} p-5`}>
            <img src={c.imageUrl} alt={c.name} className="h-32 w-full rounded-xl object-cover" />
            <h3 className="mt-3 font-bold text-gray-900">{c.name}</h3>
            <p className="mt-1 text-sm text-gray-500">{c.description}</p>
            <div className="mt-2 flex items-center justify-between text-xs text-gray-400">
              <span>Sıralama: {c.sortOrder}</span>
              <span className={`${badge} ${c.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{c.isActive ? 'Aktif' : 'Pasif'}</span>
            </div>
          </div>
        ))}
      </div>
    </AdminLayout>
  )
}

function AdminOrders() {
  const orders = useAutoshipStore(s => s.orders)
  const orderTypeLabel = (t: string) => t === 'ONE_TIME' ? 'Tek Seferlik' : t === 'AUTOSHIP_INITIAL' ? 'Oto. İlk' : 'Oto. Yenileme'
  const statusColor = (s: string) => ({ PAID: 'bg-emerald-100 text-emerald-700', PREPARING: 'bg-blue-100 text-blue-700', SHIPPED: 'bg-violet-100 text-violet-700', DELIVERED: 'bg-gray-100 text-gray-700', CANCELLED: 'bg-red-100 text-red-700' }[s] ?? 'bg-gray-100 text-gray-600')

  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Siparişler</h1>
      <div className={`${card} mt-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Sipariş No</th><th className="p-4">Kullanıcı</th><th className="p-4">Tür</th><th className="p-4">Tutar</th><th className="p-4">Ödeme</th><th className="p-4">Durum</th><th className="p-4">Tarih</th></tr></thead>
            <tbody>{orders.map(o => (
              <tr key={o.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                <td className="p-4 font-bold">{o.orderNumber}</td>
                <td className="p-4 text-gray-500">{o.userId}</td>
                <td className="p-4"><span className={`${badge} ${o.orderType === 'ONE_TIME' ? 'bg-gray-100 text-gray-700' : 'bg-blue-100 text-blue-700'}`}>{orderTypeLabel(o.orderType)}</span></td>
                <td className="p-4 font-bold">{formatCurrency(o.grandTotal)}</td>
                <td className="p-4"><span className={`${badge} ${o.paymentStatus === 'PAID' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{o.paymentStatus}</span></td>
                <td className="p-4"><span className={`${badge} ${statusColor(o.orderStatus)}`}>{o.orderStatus}</span></td>
                <td className="p-4 text-gray-500">{formatDateShort(o.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function AdminAutoships() {
  const { subscriptions, pauseSubscription, cancelSubscription } = useAutoshipStore()
  const statusColor = (s: string) => ({ ACTIVE: 'bg-emerald-100 text-emerald-700', PAUSED: 'bg-amber-100 text-amber-700', CANCELLED: 'bg-gray-200 text-gray-600', PAYMENT_FAILED: 'bg-red-100 text-red-700' }[s] ?? 'bg-gray-100 text-gray-600')

  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Otomatik Gönderimler</h1>
      <div className={`${card} mt-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Kullanıcı</th><th className="p-4">Ürün</th><th className="p-4">Adet</th><th className="p-4">Aylık Tutar</th><th className="p-4">İndirim</th><th className="p-4">Sonraki Ödeme</th><th className="p-4">Durum</th><th className="p-4">İşlem</th></tr></thead>
            <tbody>{subscriptions.map(s => {
              const p = getProductById(s.productId)
              return (
                <tr key={s.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                  <td className="p-4 text-gray-500">{s.userId}</td>
                  <td className="p-4 font-bold">{p?.name ?? s.productId}</td>
                  <td className="p-4">{s.quantity}</td>
                  <td className="p-4 font-bold">{formatCurrency(s.discountedPrice * s.quantity)}</td>
                  <td className="p-4">%{s.discountPercent}</td>
                  <td className="p-4 text-gray-500">{formatDateShort(s.nextBillingDate)}</td>
                  <td className="p-4"><span className={`${badge} ${statusColor(s.status)}`}>{s.status}</span></td>
                  <td className="p-4">
                    {s.status === 'ACTIVE' && <button onClick={() => pauseSubscription(s.id)} className="text-xs font-semibold text-amber-600 hover:text-amber-700">Duraklat</button>}
                    {s.status !== 'CANCELLED' && <button onClick={() => cancelSubscription(s.id)} className="ml-2 text-xs font-semibold text-red-500 hover:text-red-600">İptal</button>}
                  </td>
                </tr>
              )
            })}</tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function AdminPaymentAttempts() {
  const attempts = useAutoshipStore(s => s.paymentAttempts)
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Ödeme Denemeleri</h1>
      <div className={`${card} mt-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[800px] text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Kullanıcı</th><th className="p-4">Tür</th><th className="p-4">Tutar</th><th className="p-4">Durum</th><th className="p-4">Hata</th><th className="p-4">Tarih</th></tr></thead>
            <tbody>{attempts.map(a => (
              <tr key={a.id} className="border-b border-gray-50 transition hover:bg-gray-50">
                <td className="p-4 text-gray-500">{a.userId}</td>
                <td className="p-4"><span className={`${badge} bg-gray-100 text-gray-700`}>{a.paymentType}</span></td>
                <td className="p-4 font-bold">{formatCurrency(a.amount)}</td>
                <td className="p-4"><span className={`${badge} ${a.status === 'SUCCESS' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>{a.status}</span></td>
                <td className="p-4 text-sm text-red-500">{a.failureReason ?? '-'}</td>
                <td className="p-4 text-gray-500">{formatDateShort(a.createdAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function AdminShipping() {
  const orders = useAutoshipStore(s => s.orders.filter(o => o.orderStatus === 'PREPARING'))
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Kargo Yönetimi — Kargolanacak Siparişler</h1>
      {orders.length === 0 ? <div className={`${card} mt-6 p-12 text-center`}><Truck className="mx-auto h-12 w-12 text-gray-300" /><p className="mt-4 font-semibold text-gray-500">Kargolanacak sipariş yok</p></div> : (
        <div className={`${card} mt-6 overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Sipariş No</th><th className="p-4">Tür</th><th className="p-4">Kullanıcı</th><th className="p-4">Tutar</th><th className="p-4">Tarih</th></tr></thead>
              <tbody>{orders.map(o => (
                <tr key={o.id} className="border-b border-gray-50"><td className="p-4 font-bold">{o.orderNumber}</td><td className="p-4"><span className={`${badge} bg-blue-100 text-blue-700`}>{o.orderType}</span></td><td className="p-4">{o.userId}</td><td className="p-4 font-bold">{formatCurrency(o.grandTotal)}</td><td className="p-4 text-gray-500">{formatDateShort(o.createdAt)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

function AdminUsers() {
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Kullanıcılar</h1>
      <div className={`${card} mt-6 overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-100 bg-gray-50 text-xs uppercase tracking-wider text-gray-500"><tr><th className="p-4">Ad Soyad</th><th className="p-4">E-posta</th><th className="p-4">Telefon</th><th className="p-4">Rol</th><th className="p-4">Kayıt</th></tr></thead>
            <tbody>{mockUsers.map((u: any) => (
              <tr key={u.id} className="border-b border-gray-50"><td className="p-4 font-bold">{u.fullName}</td><td className="p-4">{u.email}</td><td className="p-4 text-gray-500">{u.phone ?? '-'}</td><td className="p-4"><span className={`${badge} ${u.role === 'ADMIN' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{u.role}</span></td><td className="p-4 text-gray-500">{u.createdAt}</td></tr>
            ))}</tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

function AdminSettings() {
  return (
    <AdminLayout>
      <h1 className="text-2xl font-extrabold text-gray-900">Ayarlar</h1>
      <div className={`${card} mt-6 p-6`}>
        <div className="grid gap-4 md:grid-cols-2">
          <div><label className="text-sm font-semibold text-gray-700">Global Otomatik Gönderim İndirimi (%)</label><input defaultValue={mockSettings.globalAutoshipDiscount} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
          <div><label className="text-sm font-semibold text-gray-700">Ücretsiz Kargo Eşiği (TL)</label><input defaultValue={mockSettings.freeShippingThreshold} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
          <div><label className="text-sm font-semibold text-gray-700">KDV Oranı</label><input defaultValue={mockSettings.taxRate} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
          <div><label className="text-sm font-semibold text-gray-700">Kargo Ücreti (TL)</label><input defaultValue={mockSettings.shippingFee} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
          <div><label className="text-sm font-semibold text-gray-700">Başarısız Ödeme Tekrar Deneme Sayısı</label><input defaultValue={mockSettings.failedPaymentRetryCount} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
          <div><label className="text-sm font-semibold text-gray-700">Para Birimi</label><input defaultValue={mockSettings.currency} className="mt-1 w-full rounded-xl border border-gray-200 p-3 text-sm focus:border-blue-500 focus:outline-none" /></div>
        </div>
        <button className={`${btnPrimary} mt-6`}><Settings className="h-4 w-4" /> Kaydet</button>
      </div>
    </AdminLayout>
  )
}

// ═══════════════════════════════════════════════
// APP ROUTES
// ═══════════════════════════════════════════════

export default function App() {
  const user = useUserStore(s => s.currentUser)
  const setActiveCartUser = useCartStore(s => s.setActiveUser)

  useEffect(() => {
    if (user) setActiveCartUser(user.id)
  }, [setActiveCartUser, user])

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<HomePage />} />
      <Route path="/kategoriler" element={<CategoriesPage />} />
      <Route path="/urunler" element={<ProductListPage />} />
      <Route path="/urun/:slug" element={<ProductDetailPage />} />
      <Route path="/sepet" element={<CartPage />} />
      <Route path="/favorilerim" element={<FavoritesPage />} />
      <Route path="/odeme" element={<Guard><CheckoutPage /></Guard>} />
      <Route path="/odeme/basarili" element={<PaymentSuccessPage />} />
      <Route path="/odeme/basarisiz" element={<PaymentFailedPage />} />
      <Route path="/siparis-basarili" element={<OrderSuccessPage />} />
      <Route path="/otomatik-gonderim" element={<AutoshipInfoPage />} />
      <Route path="/yardim" element={<HelpPage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/giris" element={<LoginPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/kayit" element={<RegisterPage />} />

      {/* Customer */}
      <Route path="/hesabim" element={<Guard><AccountDashboard /></Guard>} />
      <Route path="/hesabim/siparislerim" element={<Guard><AccountOrders /></Guard>} />
      <Route path="/hesabim/otomatik-gonderimlerim" element={<Guard><AccountAutoships /></Guard>} />
      <Route path="/hesabim/adreslerim" element={<Guard><AccountAddresses /></Guard>} />
      <Route path="/hesabim/kartlarim" element={<Guard><AccountCards /></Guard>} />
      <Route path="/hesabim/bildirimlerim" element={<Guard><AccountNotifications /></Guard>} />
      <Route path="/hesabim/ayarlar" element={<Guard><AccountSettings /></Guard>} />
      <Route path="/hesabim/kuponlar" element={<Guard><AccountCoupons /></Guard>} />
      <Route path="/profile" element={<Guard><AccountDashboard /></Guard>} />
      <Route path="/orders" element={<Guard><AccountOrders /></Guard>} />
      <Route path="/settings" element={<Guard><AccountSettings /></Guard>} />
      <Route path="/coupons" element={<Guard><AccountCoupons /></Guard>} />

      {/* Admin */}
      <Route path="/admin" element={<Guard role="ADMIN"><AdminDashboard /></Guard>} />
      <Route path="/admin/urunler" element={<Guard role="ADMIN"><AdminProducts /></Guard>} />
      <Route path="/admin/kategoriler" element={<Guard role="ADMIN"><AdminCategories /></Guard>} />
      <Route path="/admin/siparisler" element={<Guard role="ADMIN"><AdminOrders /></Guard>} />
      <Route path="/admin/otomatik-gonderimler" element={<Guard role="ADMIN"><AdminAutoships /></Guard>} />
      <Route path="/admin/odemeler" element={<Guard role="ADMIN"><AdminPaymentAttempts /></Guard>} />
      <Route path="/admin/kargo" element={<Guard role="ADMIN"><AdminShipping /></Guard>} />
      <Route path="/admin/kullanicilar" element={<Guard role="ADMIN"><AdminUsers /></Guard>} />
      <Route path="/admin/ayarlar" element={<Guard role="ADMIN"><AdminSettings /></Guard>} />
    </Routes>
  )
}
