'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Gauge, Edit, Trash2, Plus, Search, Filter, MapPin, User } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

export default function MetersManagement() {
  const [meters, setMeters] = useState([])
  const [users, setUsers] = useState([])
  const [zones, setZones] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterZone, setFilterZone] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [selectedMeter, setSelectedMeter] = useState(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    numero_medidor: '',
    ubicacion: '',
    zona: '',
    id_usuario: '',
    numero_servicio: '',
    tipo_servicio: 'domestico',
    estado: 'activo'
  })

  useEffect(() => {
    fetchMeters()
    fetchUsers()
    fetchZones()
  }, [])

  const fetchMeters = async () => {
    try {
      const { data, error } = await supabase
        .from('medidores')
        .select('*')
        .order('numero_medidor')

      if (error) throw error
      setMeters(data || [])
    } catch (err) {
      console.error('Error fetching meters:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchUsers = async () => {
    try {
      const { data } = await supabase
        .from('usuarios')
        .select('id, nombre')
        .eq('rol', 'usuario')
        .order('nombre')
      setUsers(data || [])
    } catch (err) {
      console.error('Error fetching users:', err)
    }
  }

  const fetchZones = async () => {
    try {
      const { data } = await supabase
        .from('zonas')
        .select('id, nombre')
        .order('nombre')
      setZones(data || [])
    } catch (err) {
      console.error('Error fetching zones:', err)
    }
  }

  const handleCreateEdit = async () => {
    if (!formData.numero_medidor || !formData.zona) {
      alert('Completa los campos requeridos')
      return
    }

    try {
      if (selectedMeter) {
        const { error } = await supabase
          .from('medidores')
          .update(formData)
          .eq('id', selectedMeter.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('medidores')
          .insert([formData])
        if (error) throw error
      }
      fetchMeters()
      setShowModal(false)
      resetForm()
      setSelectedMeter(null)
    } catch (err) {
      console.error('Error:', err)
      alert('Error al guardar el medidor')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este medidor?')) return
    try {
      const { error } = await supabase
        .from('medidores')
        .delete()
        .eq('id', id)
      if (error) throw error
      fetchMeters()
    } catch (err) {
      console.error('Error deleting:', err)
    }
  }

  const handleEdit = (meter) => {
    setSelectedMeter(meter)
    setFormData({
      numero_medidor: meter.numero_medidor,
      ubicacion: meter.ubicacion || '',
      zona: meter.zona || '',
      id_usuario: meter.id_usuario || '',
      numero_servicio: meter.numero_servicio || '',
      tipo_servicio: meter.tipo_servicio || 'domestico',
      estado: meter.estado || 'activo'
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setFormData({
      numero_medidor: '',
      ubicacion: '',
      zona: '',
      id_usuario: '',
      numero_servicio: '',
      tipo_servicio: 'domestico',
      estado: 'activo'
    })
  }

  const openNewModal = () => {
    setSelectedMeter(null)
    resetForm()
    setShowModal(true)
  }

  const getStateColor = (state) => {
    return state === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
  }

  const getUserName = (userId) => {
    const user = users.find(u => u.id === userId)
    return user ? user.nombre : 'Sin asignar'
  }

  const filtered = meters.filter(meter => {
    const matchSearch = meter.numero_medidor.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       meter.ubicacion?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchZone = filterZone === 'all' || meter.zona === filterZone
    return matchSearch && matchZone
  })

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">📏 Gestión de Medidores</h3>
          <p className="text-sm text-gray-600">Administra medidores, usuarios y ubicaciones</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={openNewModal}
          className="bg-gradient-to-r from-indigo-500 to-blue-500 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:shadow-lg transition-shadow"
        >
          <Plus size={18} /> Nuevo Medidor
        </motion.button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por número o ubicación..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterZone}
          onChange={(e) => setFilterZone(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="all">Todas las zonas</option>
          {zones.map(zone => (
            <option key={zone.id} value={zone.nombre}>{zone.nombre}</option>
          ))}
        </select>
      </div>

      {/* Meters Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Cargando medidores...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Número</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Ubicación</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Zona</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Usuario Asignado</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Tipo</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Estado</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length > 0 ? (
                  filtered.map((meter) => (
                    <motion.tr
                      key={meter.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-3 font-mono font-bold text-gray-900">{meter.numero_medidor}</td>
                      <td className="px-6 py-3 text-gray-600">{meter.ubicacion || '-'}</td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-1 text-indigo-600 font-medium">
                          <MapPin size={14} /> {meter.zona}
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-1 text-gray-700">
                          <User size={14} /> {getUserName(meter.id_usuario)}
                        </div>
                      </td>
                      <td className="px-6 py-3 text-gray-600">
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                          {meter.tipo_servicio}
                        </span>
                      </td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStateColor(meter.estado)}`}>
                          {meter.estado === 'activo' ? '✓ Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-3 flex gap-2">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleEdit(meter)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDelete(meter.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                      No se encontraron medidores
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={() => setShowModal(false)}
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-gray-800 mb-4">
                {selectedMeter ? 'Editar Medidor' : 'Nuevo Medidor'}
              </h3>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Número Medidor *</label>
                  <input
                    type="text"
                    value={formData.numero_medidor}
                    onChange={(e) => setFormData({ ...formData, numero_medidor: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Ubicación</label>
                  <input
                    type="text"
                    placeholder="Piso, apartamento, dirección..."
                    value={formData.ubicacion}
                    onChange={(e) => setFormData({ ...formData, ubicacion: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Zona *</label>
                  <select
                    value={formData.zona}
                    onChange={(e) => setFormData({ ...formData, zona: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar zona...</option>
                    {zones.map(zone => (
                      <option key={zone.id} value={zone.nombre}>{zone.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Usuario Asignado</label>
                  <select
                    value={formData.id_usuario}
                    onChange={(e) => setFormData({ ...formData, id_usuario: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Sin asignar</option>
                    {users.map(user => (
                      <option key={user.id} value={user.id}>{user.nombre}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Número de Servicio</label>
                  <input
                    type="text"
                    value={formData.numero_servicio}
                    onChange={(e) => setFormData({ ...formData, numero_servicio: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent font-mono"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tipo de Servicio</label>
                  <select
                    value={formData.tipo_servicio}
                    onChange={(e) => setFormData({ ...formData, tipo_servicio: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="domestico">Doméstico</option>
                    <option value="comercial">Comercial</option>
                    <option value="industrial">Industrial</option>
                    <option value="social">Social</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Estado</label>
                  <select
                    value={formData.estado}
                    onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="activo">Activo</option>
                    <option value="inactivo">Inactivo</option>
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setShowModal(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                  >
                    Cancelar
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleCreateEdit}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg font-medium hover:shadow-lg transition-shadow"
                  >
                    {selectedMeter ? 'Actualizar' : 'Crear'}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
