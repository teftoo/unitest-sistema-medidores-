'use client'

import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { supabase } from '@/lib/supabaseClient'
import { Search, Eye, CheckCircle, XCircle, AlertCircle, Calendar, User, Gauge } from 'lucide-react'

export default function ReadingsManagement() {
  const [readings, setReadings] = useState([])
  const [filteredReadings, setFilteredReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('todos')
  const [dateFilter, setDateFilter] = useState('')
  const [selectedReading, setSelectedReading] = useState(null)

  const fetchReadings = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('lecturas')
        .select('id, id_usuario, id_medidor, valor_lectura, fecha_lectura, tipo_lectura')
        .order('fecha_lectura', { ascending: false })
        .limit(100)
      
      if (error) throw error
      
      // Enriquecer con datos de usuarios
      const enriched = await Promise.all(
        (data || []).map(async (reading) => {
          const { data: user } = await supabase
            .from('usuarios')
            .select('nombre, correo')
            .eq('id', reading.id_usuario)
            .single()
          return { ...reading, usuario: user }
        })
      )
      
      setReadings(enriched)
      setFilteredReadings(enriched)
    } catch (err) {
      console.error('Error al cargar lecturas:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReadings()
  }, [])

  useEffect(() => {
    let filtered = readings

    if (searchTerm) {
      filtered = filtered.filter(r =>
        r.id_medidor?.toString().includes(searchTerm) ||
        r.usuario?.nombre.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }

    if (dateFilter) {
      filtered = filtered.filter(r =>
        new Date(r.fecha_lectura).toISOString().split('T')[0] === dateFilter
      )
    }

    setFilteredReadings(filtered)
  }, [searchTerm, dateFilter, readings])

  const getReadingStatus = (reading) => {
    // Aquí puedes agregar lógica de validación
    return 'válida'
  }

  return (
    <div className="space-y-6">
      {/* HEADER CON FILTROS */}
      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-800">Control de Lecturas</h2>
          <p className="text-gray-600 text-sm">Total: {filteredReadings.length} lecturas</p>
        </div>

        {/* FILTROS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Búsqueda por medidor o usuario */}
          <div className="relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Buscar por medidor o usuario..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Filtro por fecha */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 text-gray-400" size={18} />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Estadísticas rápidas */}
          <div className="flex gap-2 text-sm">
            <div className="flex-1 bg-green-50 rounded-lg p-3 border border-green-200">
              <p className="text-green-600 font-semibold">{readings.filter(r => getReadingStatus(r) === 'válida').length}</p>
              <p className="text-green-700 text-xs">Lecturas válidas</p>
            </div>
            <div className="flex-1 bg-yellow-50 rounded-lg p-3 border border-yellow-200">
              <p className="text-yellow-600 font-semibold">{readings.filter(r => r.tipo_lectura === 'manual').length}</p>
              <p className="text-yellow-700 text-xs">Registros manuales</p>
            </div>
          </div>
        </div>
      </div>

      {/* TABLA DE LECTURAS */}
      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Medidor</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Usuario</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Lectura</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Tipo</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">Fecha</th>
                  <th className="px-6 py-3 text-center text-sm font-semibold text-gray-700">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredReadings.map((reading, idx) => (
                  <motion.tr
                    key={reading.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <Gauge size={16} className="text-indigo-600" />
                        <code className="text-gray-800 font-mono font-medium">{reading.id_medidor}</code>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-gray-800 font-medium">{reading.usuario?.nombre || 'N/A'}</p>
                        <p className="text-gray-500 text-xs">{reading.usuario?.correo || 'N/A'}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-800 font-semibold">{reading.valor_lectura} m³</td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        reading.tipo_lectura === 'manual'
                          ? 'bg-yellow-100 text-yellow-700 border border-yellow-200'
                          : 'bg-blue-100 text-blue-700 border border-blue-200'
                      }`}>
                        {reading.tipo_lectura}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      {new Date(reading.fecha_lectura).toLocaleDateString('es-ES')}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <motion.button
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedReading(reading)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        <Eye size={16} />
                      </motion.button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL DE DETALLES */}
      <AnimatePresence>
        {selectedReading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
            onClick={() => setSelectedReading(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full"
            >
              <h3 className="text-xl font-bold text-gray-800 mb-6">Detalles de Lectura</h3>

              <div className="space-y-4 mb-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-600 text-sm">ID Medidor</p>
                  <p className="text-gray-800 font-semibold text-lg">{selectedReading.id_medidor}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-600 text-sm">Usuario</p>
                  <p className="text-gray-800 font-semibold">{selectedReading.usuario?.nombre}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-gray-600 text-sm">Valor de Lectura</p>
                  <p className="text-gray-800 font-semibold text-lg">{selectedReading.valor_lectura} m³</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-sm">Tipo</p>
                    <p className="text-gray-800 font-semibold capitalize">{selectedReading.tipo_lectura}</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <p className="text-gray-600 text-sm">Fecha</p>
                    <p className="text-gray-800 font-semibold text-sm">
                      {new Date(selectedReading.fecha_lectura).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedReading(null)}
                className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
              >
                Cerrar
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
