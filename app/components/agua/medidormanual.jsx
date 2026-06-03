'use client'

import { useState, useEffect } from 'react'
import { jsPDF } from 'jspdf'
import { motion, AnimatePresence } from 'framer-motion'
import { FaClipboardCheck, FaTint, FaLightbulb, FaFire, FaFilePdf, FaCheckCircle, FaChartLine, FaDollarSign, FaHashtag } from 'react-icons/fa'
import { supabase } from '@/lib/supabaseClient'
import { calcularTarifaCompleta } from '@/lib/tariffUtils'

export default function MedidorManual() {
  const [usuario, setUsuario] = useState(null)
  const [medidor, setMedidor] = useState(null)
  const [lectura, setLectura] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [pdfGenerado, setPdfGenerado] = useState(false)
  const [tipo, setTipo] = useState('Agua')
  const [lecturaAnterior, setLecturaAnterior] = useState(0)
  const [consumoCalculado, setConsumoCalculado] = useState(0)
  const [showSuccess, setShowSuccess] = useState(false)

  useEffect(() => {
    const fetchUsuario = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        const user = session?.user
        if (!user) return

        const { data: userData } = await supabase
          .from('usuarios')
          .select('*')
          .eq('correo', user.email)
          .single()
        setUsuario(userData)

        const { data: medidorData } = await supabase
          .from('medidores')
          .select('*')
          .eq('id_usuario', userData.id)
          .single()
        setMedidor(medidorData)

        if (medidorData) {
          const { data: lastReading } = await supabase
            .from('lecturas')
            .select('valor_lectura')
            .eq('id_medidor', medidorData.id)
            .order('fecha_lectura', { ascending: false })
            .limit(1)
            .single()
          
          setLecturaAnterior(lastReading?.valor_lectura || 0)
        }
      } catch (err) {
        console.error('Error fetching user or medidor:', err)
      }
    }
    fetchUsuario()
  }, [])

  useEffect(() => {
    if (lectura && !isNaN(lectura)) {
      const consumo = Math.max(0, parseFloat(lectura) - lecturaAnterior)
      setConsumoCalculado(consumo)
    } else {
      setConsumoCalculado(0)
    }
  }, [lectura, lecturaAnterior])

  const validarLectura = async () => {
    if (!lectura || isNaN(lectura) || lectura <= 0) {
      setMensaje('❌ Ingresa una lectura válida mayor que 0.')
      return
    }
    if (!usuario || !medidor) {
      setMensaje('❌ No se pudo obtener usuario o medidor.')
      return
    }

    const consumoMes = parseFloat(lectura) - lecturaAnterior

    if (consumoMes < 0) {
      setMensaje('❌ La lectura actual no puede ser menor a la anterior.')
      return
    }

    const { error: lecturaError } = await supabase
      .from('lecturas')
      .insert([{ 
        id_medidor: medidor.id, 
        id_usuario: usuario.id, 
        valor_lectura: parseFloat(lectura), 
        tipo_lectura: 'manual' 
      }])

    if (lecturaError) {
      setMensaje('❌ Error guardando la lectura en la base de datos.')
      return
    }

    setPdfGenerado(true)
    setMensaje(`✅ Lectura registrada correctamente. Consumo: ${consumoMes.toFixed(2)} m³`)
    setShowSuccess(true)
    setTimeout(() => setShowSuccess(false), 3000)
  }

  const calcularTarifa = (consumo) => {
    if (!usuario) return 0
    const tipoUsuario = usuario.tipo_usuario || 'domestico'
    const datos = calcularTarifaCompleta(consumo, tipoUsuario, usuario.descuento || 0)
    // El valor retornado aquí es tarifa unitaria promedio (para visualización), no total final
    if (consumo <= 0) return datos.cargoFijo || 0
    return (datos.totalConFactorTipo / consumo).toFixed(2)
  }

  const generarPDF = () => {
    if (!usuario || !medidor) return
    
    const consumo = Math.max(consumoCalculado, 0)
    const tipoUsuario = usuario.tipo_usuario || 'domestico'
    const tarifa = calcularTarifaCompleta(consumo, tipoUsuario, usuario.descuento || 0)

    const subtotal = tarifa.subtotal
    const cargoFijo = tarifa.cargoFijo
    const total = tarifa.totalFinal
    const montoDescuento = (tarifa.totalSinDescuento - tarifa.totalFinal).toFixed(2)

    const fechaActual = new Date()
    const mesActual = fechaActual.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
    const numeroRecibo = `${medidor.numero_medidor}-${fechaActual.getFullYear()}${String(fechaActual.getMonth() + 1).padStart(2, '0')}`

    const doc = new jsPDF()

    // ===== HEADER CON LOGO Y TÍTULO =====
    doc.setFillColor(0, 82, 156)
    doc.rect(0, 0, 210, 45, 'F')

    doc.setFontSize(28)
    doc.setTextColor(255, 255, 255)
    doc.setFont('helvetica', 'bold')
    doc.text('Administración de Consumo por Sector', 20, 20)
    
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.text('Servicio Municipal de Agua Potable y Alcantarillado', 20, 27)
    doc.text('Cochabamba - Bolivia', 20, 33)

    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('RECIBO DE CONSUMO', 140, 20)
    doc.setFontSize(9)
    doc.setFont('helvetica', 'normal')
    doc.text(`Nº ${numeroRecibo}`, 140, 27)
    doc.text(`Período: ${mesActual}`, 140, 33)

    doc.setDrawColor(0, 82, 156)
    doc.setLineWidth(0.5)
    doc.line(20, 48, 190, 48)

    // ===== DATOS DEL CLIENTE =====
    let yPos = 58
    doc.setFontSize(11)
    doc.setTextColor(0, 82, 156)
    doc.setFont('helvetica', 'bold')
    doc.text('DATOS DEL CLIENTE', 20, yPos)
    
    yPos += 8
    doc.setFontSize(10)
    doc.setTextColor(0, 0, 0)
    doc.setFont('helvetica', 'bold')
    doc.text('Cliente:', 20, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(usuario.nombre.toUpperCase(), 50, yPos)

    yPos += 6
    doc.setFont('helvetica', 'bold')
    doc.text('Dirección:', 20, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(medidor.direccion || 'No especificada', 50, yPos, { maxWidth: 140 })

    yPos += 6
    doc.setFont('helvetica', 'bold')
    doc.text('Nº Medidor:', 20, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(medidor.numero_medidor, 50, yPos)

    yPos += 6
    doc.setFont('helvetica', 'bold')
    doc.text('Categoría:', 20, yPos)
    doc.setFont('helvetica', 'normal')
    doc.text(usuario.tipo_usuario.toUpperCase(), 50, yPos)

    // ===== CAJA DE LECTURAS =====
    yPos += 12
    doc.setFillColor(240, 248, 255)
    doc.roundedRect(20, yPos, 170, 35, 3, 3, 'F')
    
    doc.setDrawColor(0, 82, 156)
    doc.setLineWidth(0.3)
    doc.roundedRect(20, yPos, 170, 35, 3, 3, 'S')

    yPos += 8
    doc.setFontSize(11)
    doc.setTextColor(0, 82, 156)
    doc.setFont('helvetica', 'bold')
    doc.text('DETALLE DE CONSUMO', 105, yPos, { align: 'center' })

    yPos += 8
    doc.setFontSize(10)
    doc.setTextColor(0, 0, 0)
    
    doc.setFont('helvetica', 'bold')
    doc.text('Lectura Anterior:', 30, yPos)
    doc.text('Lectura Actual:', 100, yPos)
    
    yPos += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(12)
    doc.text(`${lecturaAnterior} m³`, 30, yPos)
    doc.text(`${lectura} m³`, 100, yPos)

    yPos += 8
    doc.setFontSize(10)
    doc.setFont('helvetica', 'bold')
    doc.text('Consumo del Período:', 30, yPos)
    doc.setTextColor(0, 120, 60)
    doc.setFontSize(14)
    doc.text(`${consumo.toFixed(2)} m³`, 100, yPos)

    // ===== TABLA DE CÁLCULO DETALLADO =====
    yPos += 15
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('CÁLCULO DE TARIFA PROGRESIVA', 20, yPos)

    yPos += 8
    doc.setFillColor(0, 82, 156)
    doc.rect(20, yPos - 5, 170, 8, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(9)
    doc.text('Rango (m³)', 25, yPos)
    doc.text('Consumo', 80, yPos)
    doc.text('Tarifa Bs/m³', 120, yPos)
    doc.text('Subtotal Bs', 160, yPos)

    yPos += 8
    doc.setTextColor(0, 0, 0)
    doc.setFont('helvetica', 'normal')
    
    // Desglose detallado por bloques
    const bloques = [
      { label: '0 - 10', cantidad: Math.min(consumo, 10), tarifaBloque: 1.50 },
      { label: '11 - 20', cantidad: Math.max(0, Math.min(consumo - 10, 10)), tarifaBloque: 2.00 },
      { label: '21 - 30', cantidad: Math.max(0, Math.min(consumo - 20, 10)), tarifaBloque: 3.00 },
      { label: '31+', cantidad: Math.max(0, consumo - 30), tarifaBloque: 5.00 }
    ]

    bloques.forEach((bloque, i) => {
      if (bloque.cantidad > 0) {
        const montoBloque = bloque.cantidad * bloque.tarifaBloque
        if (i % 2 === 0) {
          doc.setFillColor(250, 250, 250)
          doc.rect(20, yPos - 5, 170, 8, 'F')
        }
        doc.text(bloque.label, 25, yPos)
        doc.text(`${bloque.cantidad.toFixed(2)}`, 80, yPos)
        doc.text(`${bloque.tarifaBloque.toFixed(2)}`, 120, yPos)
        doc.text(`${montoBloque.toFixed(2)}`, 160, yPos)
        yPos += 8
      }
    })

    if (tarifa.cargoFijo > 0) {
      doc.text('Cargo fijo', 25, yPos)
      doc.text('-', 80, yPos)
      doc.text('-', 120, yPos)
      doc.text(`${tarifa.cargoFijo.toFixed(2)}`, 160, yPos)
      yPos += 8
    }

    // Línea separadora
    doc.setDrawColor(200, 200, 200)
    doc.line(20, yPos, 190, yPos)
    yPos += 6

    // Subtotal
    doc.setFont('helvetica', 'bold')
    doc.text('SUBTOTAL:', 120, yPos)
    doc.text(`Bs ${subtotal.toFixed(2)}`, 160, yPos)

    // Descuento (si aplica)
    if (descuento > 0) {
      yPos += 6
      doc.setFont('helvetica', 'normal')
      doc.text(`Descuento (${(descuento * 100).toFixed(0)}%):`, 120, yPos)
      doc.text(`- Bs ${montoDescuento.toFixed(2)}`, 160, yPos)
    }

    // ===== TOTAL A PAGAR =====
    yPos += 8
    doc.setFillColor(0, 82, 156)
    doc.rect(20, yPos - 5, 170, 12, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('TOTAL A PAGAR:', 25, yPos + 2)
    doc.setFontSize(14)
    doc.text(`Bs ${total.toFixed(2)}`, 165, yPos + 2)

    // ===== INFORMACIÓN DE PAGO =====
    yPos += 18
    doc.setFontSize(10)
    doc.setTextColor(0, 0, 0)
    doc.setFont('helvetica', 'bold')
    doc.text('FORMAS DE PAGO:', 20, yPos)
    
    yPos += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.text('• Oficinas Administración de Consumo por Sector: Lunes a Viernes 8:00-17:00', 20, yPos)
    yPos += 5
    doc.text('• Bancos autorizados: Banco Unión, BNB, Banco FIE, Banco Mercantil', 20, yPos)
    yPos += 5
    doc.text('• Pago en línea: www.administracion-consumo-sector.gob.bo', 20, yPos)

    // ===== FECHA DE VENCIMIENTO =====
    yPos += 10
    const fechaVencimiento = new Date(fechaActual)
    fechaVencimiento.setDate(fechaVencimiento.getDate() + 15)
    
    doc.setFillColor(255, 245, 230)
    doc.roundedRect(20, yPos - 3, 170, 10, 2, 2, 'F')
    doc.setDrawColor(255, 140, 0)
    doc.roundedRect(20, yPos - 3, 170, 10, 2, 2, 'S')
    
    doc.setTextColor(200, 80, 0)
    doc.setFont('helvetica', 'bold')
    doc.text(`Fecha de Vencimiento: ${fechaVencimiento.toLocaleDateString('es-ES')}`, 105, yPos + 3, { align: 'center' })

    // ===== PIE DE PÁGINA =====
    yPos = 275
    doc.setDrawColor(200, 200, 200)
    doc.setLineWidth(0.3)
    doc.line(20, yPos, 190, yPos)
    
    yPos += 5
    doc.setFontSize(8)
    doc.setTextColor(100, 100, 100)
    doc.setFont('helvetica', 'italic')
    doc.text('Administración de Consumo por Sector - Servicio Municipal de Agua Potable y Alcantarillado', 105, yPos, { align: 'center' })
    yPos += 4
    doc.text('Teléfono: (4) 4258000 | www.administracion-consumo-sector.gob.bo | info@administracion-consumo-sector.gob.bo', 105, yPos, { align: 'center' })
    yPos += 4
    doc.text(`Documento generado el: ${fechaActual.toLocaleString('es-ES')}`, 105, yPos, { align: 'center' })

    // ===== MARCA DE AGUA =====
    doc.setTextColor(200, 200, 200)
    doc.setFontSize(50)
    doc.setFont('helvetica', 'bold')
    doc.text('Administración de Consumo por Sector', 105, 150, { 
      align: 'center',
      angle: 45,
      renderingMode: 'stroke'
    })

    doc.save(`Administración_de_Consumo_por_Sector_Recibo_${numeroRecibo}.pdf`)
  }

  const calcularTotal = () => {
    const consumo = Math.max(consumoCalculado, 0)
    if (!usuario) return '0.00'

    const tipoUsuario = usuario.tipo_usuario || 'domestico'
    const tarifa = calcularTarifaCompleta(consumo, tipoUsuario, usuario.descuento || 0)
    return tarifa.totalFinal.toFixed(2)
  }

  return (
    <motion.div
      className="p-6 min-h-screen"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {/* HEADER */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-slate-800 mb-2 flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl text-white">
            <FaClipboardCheck />
          </div>
          Registro de Lectura del Medidor
        </h1>
        <p className="text-slate-600">Ingresa la lectura actual que aparece en tu medidor físico de agua</p>
        <div className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-4">
          <p className="text-sm text-blue-800">
            <strong>💡 ¿Cómo leer tu medidor?</strong> El medidor tiene una pantalla con números que van aumentando. 
            Por ejemplo, si tu medidor muestra <strong>85045</strong>, ese es el número que debes ingresar abajo.
            El sistema calculará automáticamente cuánto consumiste este mes.
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* FORMULARIO */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <FaTint className="text-blue-500" />
            Ingresar Lectura del Medidor
          </h2>

          <div className="space-y-4">
            {/* Imagen explicativa */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6 mb-4">
              <div className="flex items-start gap-4">
                <div className="bg-blue-500 text-white rounded-full w-12 h-12 flex items-center justify-center text-2xl font-bold flex-shrink-0">
                  ?
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-blue-900 mb-2">¿Dónde encuentro este número?</h3>
                  <p className="text-sm text-blue-800 mb-3">
                    El medidor de agua está generalmente ubicado en:
                  </p>
                  <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                    <li>En la vereda frente a tu casa (caja metálica)</li>
                    <li>En el patio o jardín</li>
                    <li>Dentro de tu casa cerca de la entrada del agua</li>
                  </ul>
                  <div className="mt-4 bg-white rounded-lg p-4 border border-blue-300">
                    <p className="text-xs text-blue-700 mb-2 font-semibold">Ejemplo de lectura del medidor:</p>
                    <div className="flex items-center gap-4">
                      <div className="bg-slate-800 text-white font-mono text-2xl px-4 py-2 rounded-lg border-4 border-slate-600">
                        {lecturaAnterior > 0 ? String(lecturaAnterior + 15).padStart(8, '0') : '00085045'}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-slate-600">
                          Este es el número que aparece en la pantalla digital o en las ruedas numeradas del medidor.
                          <strong className="text-blue-600"> Ingresa EXACTAMENTE lo que ves.</strong>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Input de lectura mejorado */}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Lectura Actual del Medidor
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={lectura}
                  onChange={(e) => setLectura(e.target.value)}
                  placeholder={lecturaAnterior > 0 ? `Mayor a ${lecturaAnterior}` : "Ej: 85045"}
                  className="w-full px-4 py-4 pl-12 rounded-xl border-2 border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-2xl font-bold text-slate-800 tracking-wider"
                />
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                  <FaHashtag className="text-xl" />
                </div>
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-slate-500">
                  Lectura anterior: <strong className="text-slate-700">{lecturaAnterior} m³</strong>
                </span>
                {lectura && !isNaN(lectura) && parseFloat(lectura) > lecturaAnterior && (
                  <span className="text-green-600 font-semibold flex items-center gap-1">
                    <FaCheckCircle /> Válida
                  </span>
                )}
              </div>
            </div>

            {/* Vista previa del consumo */}
            {consumoCalculado > 0 && consumoCalculado < 1000 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-200 rounded-xl p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-emerald-700 font-semibold mb-1">Consumo estimado:</p>
                    <p className="text-3xl font-black text-emerald-600">{consumoCalculado.toFixed(2)} m³</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-emerald-700 font-semibold mb-1">Total aprox:</p>
                    <p className="text-2xl font-black text-emerald-600">Bs {calcularTotal()}</p>
                  </div>
                </div>
              </motion.div>
            )}

            {/* Alerta de consumo excesivo */}
            {consumoCalculado > 100 && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-orange-50 border-2 border-orange-300 rounded-xl p-4"
              >
                <p className="text-orange-800 font-semibold flex items-center gap-2">
                  ⚠️ Consumo muy alto detectado
                </p>
                <p className="text-sm text-orange-700 mt-1">
                  El consumo de {consumoCalculado.toFixed(2)} m³ es inusualmente alto. Por favor verifica que hayas ingresado 
                  la lectura correcta del medidor.
                </p>
              </motion.div>
            )}

            {/* Botón registrar */}
            <motion.button
              onClick={validarLectura}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg"
            >
              <FaClipboardCheck /> Registrar Lectura
            </motion.button>

            {/* Mensaje de estado */}
            <AnimatePresence mode="wait">
              {mensaje && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`p-4 rounded-lg border-l-4 ${
                    mensaje.includes('✅')
                      ? 'bg-green-50 border-green-500 text-green-800'
                      : 'bg-red-50 border-red-500 text-red-700'
                  }`}
                >
                  <p className="font-medium">{mensaje}</p>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Botón generar PDF */}
            {pdfGenerado && (
              <motion.button
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={generarPDF}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-br from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-lg"
              >
                <FaFilePdf /> Descargar Recibo Administración de Consumo por Sector
              </motion.button>
            )}
          </div>
        </div>

        {/* INFORMACIÓN Y CÁLCULOS */}
        <div className="space-y-6">
          {/* Card de información del usuario */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-slate-200">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
              <div className="bg-blue-100 p-2 rounded-lg">
                <FaClipboardCheck className="text-blue-600" />
              </div>
              Resumen de tu Medidor
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between py-3 border-b border-slate-200">
                <span className="text-slate-600">👤 Usuario:</span>
                <span className="font-bold text-slate-800">{usuario?.nombre || 'Cargando...'}</span>
              </div>
              <div className="flex justify-between py-3 border-b border-slate-200">
                <span className="text-slate-600">🔢 Nº Medidor:</span>
                <span className="font-bold text-slate-800 font-mono">{medidor?.numero_medidor || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-3 border-b border-slate-200">
                <span className="text-slate-600">📍 Dirección:</span>
                <span className="font-semibold text-slate-800 text-right max-w-[200px]">{medidor?.direccion || 'N/A'}</span>
              </div>
              <div className="flex justify-between py-3">
                <span className="text-slate-600">🏠 Categoría:</span>
                <span className="font-bold text-blue-600 uppercase">{usuario?.tipo_usuario || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Cards de estadísticas */}
          <div className="grid grid-cols-2 gap-4">
            <motion.div 
              className="bg-gradient-to-br from-slate-600 to-slate-700 rounded-xl p-5 text-white shadow-lg"
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <FaChartLine className="text-2xl opacity-80" />
                <span className="text-xs bg-white/20 px-2 py-1 rounded-full">Mes pasado</span>
              </div>
              <p className="text-3xl font-black mb-1">{lecturaAnterior}</p>
              <p className="text-sm opacity-90">Lectura anterior</p>
              <p className="text-xs opacity-70 mt-1">Lo que marcaba tu medidor</p>
            </motion.div>

            <motion.div 
              className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl p-5 text-white shadow-lg"
              whileHover={{ scale: 1.02 }}
            >
              <div className="flex items-center justify-between mb-2">
                <FaTint className="text-2xl opacity-80" />
                <span className="text-xs bg-white/20 px-2 py-1 rounded-full">Este mes</span>
              </div>
              <p className="text-3xl font-black mb-1">{consumoCalculado > 0 && consumoCalculado < 1000 ? consumoCalculado.toFixed(2) : '0.00'} m³</p>
              <p className="text-sm opacity-90">Consumo calculado</p>
              <p className="text-xs opacity-70 mt-1">Lo que usaste de agua</p>
            </motion.div>
          </div>

          {/* Card de total a pagar */}
          <motion.div 
            className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg"
            whileHover={{ scale: 1.02 }}
          >
            <div className="flex items-center justify-between mb-3">
              <FaDollarSign className="text-3xl opacity-80" />
              <span className="text-sm bg-white/20 px-3 py-1 rounded-full">A pagar</span>
            </div>
            <p className="text-4xl font-black mb-2">Bs {calcularTotal()}</p>
            <div className="bg-white/20 rounded-lg p-3 mt-3">
              <p className="text-sm opacity-90 mb-1">Detalle del cálculo:</p>
              <p className="text-xs opacity-75">
                Consumo: {consumoCalculado > 0 && consumoCalculado < 1000 ? consumoCalculado.toFixed(2) : '0.00'} m³ × Tarifa progresiva Administración de Consumo por Sector
              </p>
              {usuario?.descuento > 0 && (
                <p className="text-xs opacity-75 mt-1">
                  Descuento aplicado: {(usuario.descuento * 100).toFixed(0)}%
                </p>
              )}
              <p className="text-xs opacity-75 mt-2 italic">
                *Tarifa progresiva: paga menos por los primeros m³
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Toast de éxito */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div 
            initial={{ opacity: 0, y: 50 }} 
            animate={{ opacity: 1, y: 0 }} 
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 right-6 bg-gradient-to-br from-green-600 to-emerald-600 text-white px-5 py-3 rounded-xl shadow-lg flex items-center gap-2"
          >
            <FaCheckCircle /> Lectura registrada con éxito!
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}