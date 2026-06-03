'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { User, Edit, Trash2, Plus, Search, Filter, MapPin, CheckCircle } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

export default function TechniciansManagement() {
  const [technicians, setTechnicians] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [selectedTech, setSelectedTech] = useState(null)
  const [zones, setZones] = useState([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    estado: 'activo',
    zona_asignada: '',
    especialidad: 'general'
  })

  useEffect(() => {
    fetchTechnicians()
    fetchZones()
  }, [])

  const fetchTechnicians = async () => {
    try {
      const { data, error } = await supabase
        .from('usuarios')
        .select('*')
        .eq('rol', 'tecnico')
        .order('nombre')

      if (error) throw error
      setTechnicians(data || [])
    } catch (err) {
      console.error('Error fetching technicians:', err)
    } finally {
      setLoading(false)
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
    if (!formData.nombre || !formData.correo) {
      alert('Completa los campos requeridos')
      return
    }

    try {
      if (selectedTech) {
        const { error } = await supabase
          .from('usuarios')
          .update(formData)
          .eq('id', selectedTech.id)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('usuarios')
          .insert([{ ...formData, rol: 'tecnico', tipo_usuario: 'tecnico' }])
        if (error) throw error
      }
      fetchTechnicians()
      setShowModal(false)
      setFormData({
        nombre: '',
        correo: '',
        telefono: '',
        estado: 'activo',
        zona_asignada: '',
        especialidad: 'general'
      })
      setSelectedTech(null)
    } catch (err) {
      console.error('Error:', err)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('¿Eliminar este técnico?')) return
    try {
      const { error } = await supabase
        .from('usuarios')
        .delete()
        .eq('id', id)
      if (error) throw error
      fetchTechnicians()
    } catch (err) {
      console.error('Error deleting:', err)
    }
  }

  const handleEdit = (tech) => {
    setSelectedTech(tech)
    setFormData({
      nombre: tech.nombre,
      correo: tech.correo,
      telefono: tech.telefono || '',
      estado: tech.estado || 'activo',
      zona_asignada: tech.zona_asignada || '',
      especialidad: tech.especialidad || 'general'
    })
    setShowModal(true)
  }

  const openNewModal = () => {
    setSelectedTech(null)
    setFormData({
      nombre: '',
      correo: '',
      telefono: '',
      estado: 'activo',
      zona_asignada: '',
      especialidad: 'general'
    })
    setShowModal(true)
  }

  const getStatusColor = (status) => {
    return status === 'activo' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
  }

  const filtered = technicians.filter(tech => {
    const matchSearch = tech.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
                       tech.correo.toLowerCase().includes(searchTerm.toLowerCase())
    const matchStatus = filterStatus === 'all' || tech.estado === filterStatus
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">👨‍🔧 Gestión de Técnicos</h3>
          <p className="text-sm text-gray-600">Administra técnicos, zonas y asignaciones</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={openNewModal}
          className="bg-gradient-to-r from-indigo-500 to-blue-500 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:shadow-lg transition-shadow"
        >
          <Plus size={18} /> Nuevo Técnico
        </motion.button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por nombre o correo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        >
          <option value="all">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="inactivo">Inactivos</option>
        </select>
      </div>

      {/* Technicians Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Cargando técnicos...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Nombre</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Correo</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Teléfono</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Zona Asignada</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Estado</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length > 0 ? (
                  filtered.map((tech) => (
                    <motion.tr
                      key={tech.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-3 font-medium text-gray-900">{tech.nombre}</td>
                      <td className="px-6 py-3 text-gray-600">{tech.correo}</td>
                      <td className="px-6 py-3 text-gray-600">{tech.telefono || '-'}</td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-1 text-gray-700">
                          <MapPin size={16} className="text-indigo-500" />
                          {tech.zona_asignada || 'Sin asignar'}
                        </div>
                      </td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(tech.estado)}`}>
                          {tech.estado === 'activo' ? '✓ Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-3 flex gap-2">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleEdit(tech)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleDelete(tech.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                      No se encontraron técnicos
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
                {selectedTech ? 'Editar Técnico' : 'Nuevo Técnico'}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Nombre *</label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Correo *</label>
                  <input
                    type="email"
                    value={formData.correo}
                    onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Teléfono</label>
                  <input
                    type="tel"
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Zona Asignada</label>
                  <select
                    value={formData.zona_asignada}
                    onChange={(e) => setFormData({ ...formData, zona_asignada: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Seleccionar zona...</option>
                    {zones.map(zone => (
                      <option key={zone.id} value={zone.nombre}>{zone.nombre}</option>
                    ))}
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
                    {selectedTech ? 'Actualizar' : 'Crear'}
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
