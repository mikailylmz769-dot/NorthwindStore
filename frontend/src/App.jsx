import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Boxes, Layers, LayoutDashboard, LogOut, Package, Plus, Search, Pencil, Trash2, X } from 'lucide-react'
import api from './api'

function AuthPage({ mode, onAuth }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const isRegister = mode === 'register'

  useEffect(() => {
    setForm({ fullName: '', email: '', password: '' })
    setError('')
  }, [mode])

  async function submit(e) {
    e.preventDefault(); setError('')
    try {
      const endpoint = isRegister ? '/auth/register' : '/auth/login'
      const { data } = await api.post(endpoint, form)
      const serialized = JSON.stringify(data)
      localStorage.setItem('northwind_user', serialized)
      localStorage.setItem('northwind_name', data.fullName)
      onAuth(serialized)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.detail || 'İşlem gerçekleştirilemedi. Bilgileri kontrol edin.')
    }
  }

  return <div className="auth-page"><div className="auth-card">
    <div className="brand-mark"><Boxes size={25}/></div>
    <h1>Northwind Store</h1><p className="muted">{isRegister ? 'Yeni hesap oluşturun' : 'Yönetim panelinize giriş yapın'}</p>
    <form onSubmit={submit} autoComplete="off">
      {isRegister && <label>Ad Soyad<input required autoComplete="off" value={form.fullName} onChange={e=>setForm({...form,fullName:e.target.value})} placeholder="Adınız Soyadınız"/></label>}
      <label>E-posta<input type="email" required autoComplete="off" readOnly onFocus={e=>e.target.removeAttribute('readonly')} value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="ornek@mail.com"/></label>
      <label>Şifre<input type="password" minLength="6" required autoComplete="new-password" readOnly onFocus={e=>e.target.removeAttribute('readonly')} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="En az 6 karakter"/></label>
      {error && <div className="error">{error}</div>}
      <button className="primary full">{isRegister ? 'Kayıt Ol' : 'Giriş Yap'}</button>
    </form>
    <p className="auth-switch">{isRegister ? 'Zaten hesabınız var mı?' : 'Hesabınız yok mu?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Giriş yap' : 'Kayıt ol'}</Link></p>
  </div></div>
}

function ProductModal({ product, categories, close, saved }) {
  const [form, setForm] = useState(product || { name:'', description:'', unitPrice:0, unitsInStock:0, categoryId:'' })
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setError('')
    const payload = { ...form, unitPrice:Number(form.unitPrice), unitsInStock:Number(form.unitsInStock), categoryId:form.categoryId ? Number(form.categoryId) : null }
    try {
      if (product) await api.put(`/products/${product.id}`, payload)
      else await api.post('/products', payload)
      saved(); close()
    } catch (err) { setError(err.response?.data?.message || 'Ürün kaydedilemedi.') }
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal">
    <div className="modal-head"><h2>{product ? 'Ürünü Düzenle' : 'Yeni Ürün'}</h2><button className="icon-btn" onClick={close}><X/></button></div>
    <form onSubmit={submit}>
      <label>Ürün adı<input required maxLength="150" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Açıklama<textarea value={form.description || ''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      <div className="form-row">
        <label>Fiyat<input type="number" min="0" step="0.01" required value={form.unitPrice} onChange={e=>setForm({...form,unitPrice:e.target.value})}/></label>
        <label>Stok<input type="number" min="0" required value={form.unitsInStock} onChange={e=>setForm({...form,unitsInStock:e.target.value})}/></label>
      </div>
      <label>Kategori<select value={form.categoryId || ''} onChange={e=>setForm({...form,categoryId:e.target.value})}><option value="">Kategori seçin</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      {error && <div className="error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={close}>İptal</button><button className="primary">Kaydet</button></div>
    </form>
  </div></div>
}

function CategoryModal({ category, close, saved }) {
  const [form, setForm] = useState(category || { name:'', description:'' })
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault(); setError('')
    const payload = { name: form.name, description: form.description || null }
    try {
      if (category) await api.put(`/categories/${category.id}`, payload)
      else await api.post('/categories', payload)
      saved(); close()
    } catch (err) { setError(err.response?.data?.message || err.response?.data?.detail || 'Kategori kaydedilemedi.') }
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}><div className="modal">
    <div className="modal-head"><h2>{category ? 'Kategoriyi Düzenle' : 'Yeni Kategori'}</h2><button className="icon-btn" onClick={close}><X/></button></div>
    <form onSubmit={submit}>
      <label>Kategori adı<input required maxLength="100" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Açıklama<textarea maxLength="500" value={form.description || ''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
      {error && <div className="error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={close}>İptal</button><button className="primary">Kaydet</button></div>
    </form>
  </div></div>
}

function Dashboard({ onLogout }) {
  const [products,setProducts] = useState([])
  const [categories,setCategories] = useState([])
  const [search,setSearch] = useState('')
  const [modal,setModal] = useState(null)
  const [categoryModal,setCategoryModal] = useState(null)
  const [error,setError] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const view = location.pathname === '/categories' ? 'categories' : location.pathname === '/products' ? 'products' : 'overview'
  const titles = { overview: 'Genel Bakış', products: 'Ürünler', categories: 'Kategoriler' }
  async function load() {
    try {
      const [p,c] = await Promise.all([api.get('/products'),api.get('/categories')])
      setProducts(p.data); setCategories(c.data); setError('')
    } catch { setError('Veriler yüklenemedi. Backend ve veritabanı bağlantısını kontrol edin.') }
  }
  useEffect(()=>{load()},[])
  useEffect(()=>{setSearch('')},[location.pathname])
  async function remove(id) {
    if (!confirm('Bu ürünü silmek istediğinize emin misiniz?')) return
    try { await api.delete(`/products/${id}`); load() } catch { setError('Ürün silinemedi.') }
  }
  async function removeCategory(id) {
    if (!confirm('Bu kategoriyi silmek istediğinize emin misiniz?')) return
    try { await api.delete(`/categories/${id}`); load() } catch { setError('Kategori silinemedi.') }
  }
  function logout() {
    localStorage.removeItem('northwind_user')
    localStorage.removeItem('northwind_name')
    onLogout()
    navigate('/login')
  }
  const filteredProducts = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
  const filteredCategories = categories.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
  const productCountByCategory = products.reduce((acc, p) => {
    if (p.categoryId) acc[p.categoryId] = (acc[p.categoryId] || 0) + 1
    return acc
  }, {})
  return <div className="app-shell">
    <aside className="sidebar"><div className="side-brand"><Boxes/> <span>Northwind</span></div>
      <div className="nav-label">MENÜ</div>
      <button type="button" className={`nav-item${view==='overview' ? ' active' : ''}`} onClick={()=>navigate('/')}><LayoutDashboard size={18}/> Genel Bakış</button>
      <button type="button" className={`nav-item${view==='products' ? ' active' : ''}`} onClick={()=>navigate('/products')}><Package size={18}/> Ürünler</button>
      <button type="button" className={`nav-item${view==='categories' ? ' active' : ''}`} onClick={()=>navigate('/categories')}><Layers size={18}/> Kategoriler</button>
      <div className="sidebar-bottom"><button type="button" onClick={logout} className="logout"><LogOut size={18}/> Çıkış Yap</button></div>
    </aside>
    <main className="main"><header className="topbar"><div><span className="muted">Yönetim Paneli</span><h2>{titles[view]}</h2></div><div className="user-chip">{localStorage.getItem('northwind_name') || 'Kullanıcı'}</div></header>
      <section className="content">
        {view==='overview' && <>
          <div className="welcome"><div><h1>Merhaba, {localStorage.getItem('northwind_name') || 'Hoş geldiniz'} 👋</h1><p>Northwind ürün yönetim sistemine hoş geldiniz.</p></div><button className="primary" onClick={()=>setModal({})}><Plus size={18}/> Ürün Ekle</button></div>
          <div className="stats"><div className="stat-card"><span className="stat-icon"><Package/></span><div><p>Toplam Ürün</p><strong>{products.length}</strong></div></div><div className="stat-card"><span className="stat-icon purple"><Boxes/></span><div><p>Toplam Kategori</p><strong>{categories.length}</strong></div></div><div className="stat-card"><span className="stat-icon green"><Package/></span><div><p>Toplam Stok</p><strong>{products.reduce((n,p)=>n+p.unitsInStock,0)}</strong></div></div></div>
        </>}
        {view==='categories' ? <div className="panel"><div className="panel-head"><div><h2>Kategoriler</h2><p className="muted">Ürün kategorilerinizi görüntüleyin ve yönetin.</p></div><div className="panel-actions"><div className="search"><Search size={17}/><input placeholder="Kategori ara..." value={search} onChange={e=>setSearch(e.target.value)}/></div><button className="primary" onClick={()=>setCategoryModal({})}><Plus size={18}/> Kategori Ekle</button></div></div>
          {error && <div className="error">{error}</div>}
          <div className="table-wrap"><table><thead><tr><th>KATEGORİ</th><th>AÇIKLAMA</th><th>ÜRÜN SAYISI</th><th>İŞLEMLER</th></tr></thead><tbody>
            {filteredCategories.map(c=><tr key={c.id}><td><strong>{c.name}</strong></td><td>{c.description || 'Açıklama yok'}</td><td><span className="stock">{productCountByCategory[c.id] || 0}</span></td><td><button className="table-action" title="Düzenle" onClick={()=>setCategoryModal(c)}><Pencil size={16}/></button><button className="table-action danger" title="Sil" onClick={()=>removeCategory(c.id)}><Trash2 size={16}/></button></td></tr>)}
            {!filteredCategories.length && <tr><td colSpan="4" className="empty-state">Gösterilecek kategori bulunamadı.</td></tr>}
          </tbody></table></div>
        </div> : <div className="panel"><div className="panel-head"><div><h2>Ürünler</h2><p className="muted">Ürünlerinizi görüntüleyin ve yönetin.</p></div><div className="panel-actions"><div className="search"><Search size={17}/><input placeholder="Ürün ara..." value={search} onChange={e=>setSearch(e.target.value)}/></div>{view==='products' && <button className="primary" onClick={()=>setModal({})}><Plus size={18}/> Ürün Ekle</button>}</div></div>
          {error && <div className="error">{error}</div>}
          <div className="table-wrap"><table><thead><tr><th>ÜRÜN</th><th>KATEGORİ</th><th>FİYAT</th><th>STOK</th><th>İŞLEMLER</th></tr></thead><tbody>
            {filteredProducts.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.description || 'Açıklama yok'}</small></td><td>{p.categoryName || '—'}</td><td>{Number(p.unitPrice).toFixed(2)} ₺</td><td><span className={p.unitsInStock===0?'stock empty':'stock'}>{p.unitsInStock}</span></td><td><button className="table-action" title="Düzenle" onClick={()=>setModal(p)}><Pencil size={16}/></button><button className="table-action danger" title="Sil" onClick={()=>remove(p.id)}><Trash2 size={16}/></button></td></tr>)}
            {!filteredProducts.length && <tr><td colSpan="5" className="empty-state">Gösterilecek ürün bulunamadı.</td></tr>}
          </tbody></table></div>
        </div>}
      </section>
    </main>
    {modal && <ProductModal product={modal.id ? modal : null} categories={categories} close={()=>setModal(null)} saved={load}/>}
    {categoryModal && <CategoryModal category={categoryModal.id ? categoryModal : null} close={()=>setCategoryModal(null)} saved={load}/>}
  </div>
}

export default function App() {
  const [user, setUser] = useState(() => localStorage.getItem('northwind_user'))
  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/"/> : <AuthPage mode="login" onAuth={setUser}/>}/>
    <Route path="/register" element={user ? <Navigate to="/"/> : <AuthPage mode="register" onAuth={setUser}/>}/>
    <Route path="/*" element={user ? <Dashboard onLogout={()=>setUser(null)}/> : <Navigate to="/login"/>}/>
  </Routes>
}
