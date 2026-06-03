'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AlertCircle, Edit, Plus, Search, Filter, Clock, CheckCircle, MessageSquare } from 'lucide-react'
import { supabase } from '@/lib/supabaseClient'

export default function ReportsManagement() {
  const [reports, setReports] = useState([])
  const [technicians, setTechnicians] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterStatus, setFilterStatus] = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [selectedReport, setSelectedReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    estado: 'pendiente',
    id_tecnico_asignado: '',
    observaciones: ''
  })

  useEffect(() => {
    fetchReports()
    fetchTechnicians()
  }, [])

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from('reportes')
        .select('*')
        .order('fecha_reporte', { ascending: false })

      if (error) throw error
      setReports(data || [])
    } catch (err) {
      console.error('Error fetching reports:', err)
    } finally {
      setLoading(false)
    }
  }

  const fetchTechnicians = async () => {
    try {
      const { data } = await supabase
        .from('usuarios')
        .select('id, nombre')
        .eq('rol', 'tecnico')
        .order('nombre')
      setTechnicians(data || [])
    } catch (err) {
      console.error('Error fetching technicians:', err)
    }
  }

  const handleUpdateReport = async () => {
    try {
      const { error } = await supabase
        .from('reportes')
        .update({
          estado: formData.estado,
          id_tecnico_asignado: formData.id_tecnico_asignado,
          observaciones: formData.observaciones
        })
        .eq('id', selectedReport.id)

      if (error) throw error
      fetchReports()
      setShowModal(false)
      setSelectedReport(null)
    } catch (err) {
      console.error('Error updating report:', err)
      alert('Error al actualizar el reporte')
    }
  }

  const handleViewDetail = (report) => {
    setSelectedReport(report)
    setFormData({
      estado: report.estado || 'pendiente',
      id_tecnico_asignado: report.id_tecnico_asignado || '',
      observaciones: report.observaciones || ''
    })
    setShowModal(true)
  }

  const getStatusColor = (status) => {
    switch(status) {
      case 'resuelto': return 'bg-green-100 text-green-800'
      case 'en_revision': return 'bg-blue-100 text-blue-800'
      case 'pendiente': return 'bg-yellow-100 text-yellow-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status) => {
    switch(status) {
      case 'resuelto': return <CheckCircle size={14} />
      case 'en_revision': return <Clock size={14} />
      case 'pendiente': return <AlertCircle size={14} />
      default: return null
    }
  }

  const getTechnicianName = (techId) => {
    const tech = technicians.find(t => t.id === techId)
    return tech ? tech.nombre : 'Sin asignar'
  }

  const filtered = reports.filter(report => {
    const matchSearch = (report.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        report.id?.toString().includes(searchTerm))
    const matchStatus = filterStatus === 'all' || report.estado === filterStatus
    return matchSearch && matchStatus
  })

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-gray-800">📋 Gestión de Reportes</h3>
          <p className="text-sm text-gray-600">Administra reportes y asignaciones a técnicos</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex-1 min-w-[200px] relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Buscar por descripción..."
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
          <option value="pendiente">Pendiente</option>
          <option value="en_revision">En Revisión</option>
          <option value="resuelto">Resuelto</option>
        </select>
      </div>

      {/* Reports Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Cargando reportes...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">ID</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Descripción</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Tipo</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Técnico Asignado</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Estado</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Fecha</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length > 0 ? (
                  filtered.map((report) => (
                    <motion.tr
                      key={report.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-3 font-mono font-bold text-indigo-600">#{report.id}</td>
                      <td className="px-6 py-3 text-gray-600 max-w-xs truncate">{report.descripcion}</td>
                      <td className="px-6 py-3">
                        <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                          {report.tipo_reporte || 'General'}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-gray-600">{getTechnicianName(report.id_tecnico_asignado)}</td>
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${getStatusColor(report.estado)}`}>
                            {getStatusIcon(report.estado)}
                            {report.estado === 'en_revision' ? 'En Revisión' : report.estado?.charAt(0).toUpperCase() + report.estado?.slice(1)}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-gray-600 text-xs">
                        {report.fecha_reporte ? new Date(report.fecha_reporte).toLocaleDateString() : '-'}
                      </td>
                      <td className="px-6 py-3">
                        <motion.button
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => handleViewDetail(report)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        >
                          <Edit size={16} />
                        </motion.button>
                      </td>
                    </motion.tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="px-6 py-8 text-center text-gray-500">
                      No se encontraron reportes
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
        {showModal && selectedReport && (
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
              className="bg-white rounded-lg p-6 w-full max-w-lg shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-lg font-bold text-gray-800 mb-4">Editar Reporte #{selectedReport.id}</h3>

              <div className="space-y-4">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Descripción:</p>
                  <p className="font-medium text-gray-800">{selectedReport.descripcion}</p>
                </div>

                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Tipo de Reporte:</p>
                  <p className="font-medium text-gray-800">{selectedReport.tipo_reporte || 'General'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Técnico Asignado</label>
                  <select
                    value={formData.id_tecnico_asignado}
                    onChange={(e) => setFormData({ ...formData, id_tecnico_asignado: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  >
                    <option value="">Sin asignar</option>
                    {technicians.map(tech => (
                      <option key={tech.id} value={tech.id}>{tech.nombre}</option>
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
                    <option value="pendiente">Pendiente</option>
                    <option value="en_revision">En Revisión</option>
                    <option value="resuelto">Resuelto</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Observaciones</label>
                  <textarea
                    value={formData.observaciones}
                    onChange={(e) => setFormData({ ...formData, observaciones: e.target.value })}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    placeholder="Agregar observaciones..."
                  />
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
                    onClick={handleUpdateReport}
                    className="flex-1 px-4 py-2 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-lg font-medium hover:shadow-lg transition-shadow"
                  >
                    Actualizar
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
