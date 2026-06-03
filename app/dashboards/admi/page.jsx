'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabaseClient'

// Componentes Admin
import AdminSidebar from '@/app/components/admi/AdminSidebar'
import AdminHeader from '@/app/components/admi/AdminHeader'
import StatsCard from '@/app/components/admi/StatsCard'
import UsersManagement from '@/app/components/admi/UsersManagement'
import TechniciansManagement from '@/app/components/admi/TechniciansManagement'
import MetersManagement from '@/app/components/admi/MetersManagement'
import ReadingsManagement from '@/app/components/admi/ReadingsManagement'
import ReportsManagement from '@/app/components/admi/ReportsManagement'
import BillingManagement from '@/app/components/admi/BillingManagement'
import ZonesManagement from '@/app/components/admi/ZonesManagement'
import AlertsPanel from '@/app/components/admi/AlertsPanel'
import AuditoryTrail from '@/app/components/admi/AuditoryTrail'
import TariffConfiguration from '@/app/components/admi/TariffConfiguration'

import { Users, UserCheck, Gauge, FileText, CreditCard, MapPin, AlertTriangle, ShieldCheck, Settings, BarChart3, TrendingUp, Droplets, DollarSign } from 'lucide-react'

const menuItems = [
  { id: 'dashboard', label: 'Panel Principal', icon: BarChart3 },
  { id: 'usuarios', label: 'Usuarios', icon: Users },
  { id: 'tecnicos', label: 'Técnicos', icon: UserCheck },
  { id: 'medidores', label: 'Medidores', icon: Gauge },
  { id: 'lecturas', label: 'Lecturas', icon: FileText },
  { id: 'reportes', label: 'Reportes', icon: FileText },
  { id: 'facturacion', label: 'Facturación', icon: CreditCard },
  { id: 'zonas', label: 'Zonas/Sectores', icon: MapPin },
  { id: 'alertas', label: 'Alertas', icon: AlertTriangle },
  { id: 'auditoria', label: 'Auditoría', icon: ShieldCheck },
  { id: 'tarifas', label: 'Tarifas', icon: Settings }
]

export default function AdminDashboard() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState('dashboard')

  const logout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const renderContent = () => {
    switch(activeTab) {
      case 'usuarios':
        return <UsersManagement />
      case 'tecnicos':
        return <TechniciansManagement />
      case 'medidores':
        return <MetersManagement />
      case 'lecturas':
        return <ReadingsManagement />
      case 'reportes':
        return <ReportsManagement />
      case 'facturacion':
        return <BillingManagement />
      case 'zonas':
        return <ZonesManagement />
      case 'alertas':
        return <AlertsPanel />
      case 'auditoria':
        return <AuditoryTrail />
      case 'tarifas':
        return <TariffConfiguration />
      case 'dashboard':
      default:
        return <DashboardHome />
    }
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar activeTab={activeTab} setActiveTab={setActiveTab} onLogout={logout} />

      {/* Main Content */}
      <div className="flex-1 ml-64">
        {/* Header */}
        <AdminHeader />

        {/* Page Content */}
        <main className="p-8">
          {/* Module Navigation Tabs */}
          <div className="mb-6 bg-white rounded-lg border border-gray-200 p-3 overflow-x-auto">
            <div className="flex gap-2 min-w-max">
              {menuItems.map((item) => {
                const Icon = item.icon
                return (
                  <motion.button
                    key={item.id}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab(item.id)}
                    className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-2 whitespace-nowrap ${
                      activeTab === item.id
                        ? 'bg-gradient-to-r from-indigo-500 to-blue-500 text-white shadow-lg'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <Icon size={16} /> {item.label}
                  </motion.button>
                )
              })}
            </div>
          </div>

          {/* Content Render */}
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {renderContent()}
          </motion.div>
        </main>
      </div>
    </div>
  )
}

/* Dashboard Home Component */
function DashboardHome() {
  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-lg p-8 text-white"
      >
        <h2 className="text-3xl font-bold mb-2">Bienvenido al Panel de Administración</h2>
        <p className="text-indigo-100">Gestión centralizada del sistema digital de lectura de medidores - Consumo Net</p>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Usuarios Activos"
          value="156"
          icon={Users}
          color="indigo"
          trend="+12%"
          description="Este mes"
        />
        <StatsCard
          title="Lecturas Registradas"
          value="1,248"
          icon={BarChart3}
          color="blue"
          trend="+8%"
          description="Este mes"
        />
        <StatsCard
          title="Consumo Total"
          value="8,920"
          icon={Droplets}
          color="green"
          trend="+5%"
          description="m³ este mes"
        />
        <StatsCard
          title="Ingresos"
          value="45,230"
          icon={DollarSign}
          color="purple"
          trend="+15%"
          description="Bs este mes"
        />
      </div>

      {/* Information Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Access */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Acceso Rápido</h3>
          <div className="space-y-2">
            <p className="text-sm text-gray-600">
              ✓ Gestiona usuarios, técnicos y medidores desde el menú lateral
            </p>
            <p className="text-sm text-gray-600">
              ✓ Visualiza alertas y anomalías en tiempo real
            </p>
            <p className="text-sm text-gray-600">
              ✓ Configura tarifas progresivas y factores por tipo de usuario
            </p>
            <p className="text-sm text-gray-600">
              ✓ Genera reportes y facturación automatizada
            </p>
            <p className="text-sm text-gray-600">
              ✓ Consulta el historial completo de auditoría
            </p>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Estado del Sistema</h3>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm text-gray-700">Base de datos: <span className="font-semibold">Conectado</span></span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm text-gray-700">API: <span className="font-semibold">Operacional</span></span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span className="text-sm text-gray-700">Autenticación: <span className="font-semibold">Activa</span></span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-sm text-gray-700">Sincronización: <span className="font-semibold">En progreso</span></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

