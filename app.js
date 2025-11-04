// --- CONSTANTS ---
const PERSONALITY_TRAITS = [
  'Rígido', 'Amistoso', 'Serio', 'Carismático', 'Distante', 'Estructurado',
  'Arrogante', 'Riguroso', 'Autoritario', 'Permisivo', 'Tranquilo', 'Estricto',
  'Dialogante', 'Tolerante', 'Protagonista', 'Ciclotímico', 'Excéntrico',
  'Inseguro', 'Inflexible', 'Metódico', 'Empático', 'Inteligente'
];
const LEARNING_ATTITUDES = [
  'Abierto al aprendizaje', 'Cerrado al aprendizaje', 'Simulador',
  'Negativo para el grupo', 'Positivo para el grupo'
];
const MATCH_MANAGEMENT_TRAITS = [
  'Mejora el rendimiento en los juegos dificiles',
  'Empeora el rendimiento en los juegos dificiles',
];
const FITNESS_LEVELS = [
  'Excelente Fitness', 'Buen Fitness', 'Fitness Adecuado',
  'Fitness por debajo de adecuado', 'Fitness malo'
];
const INITIAL_MATCH_DETAILS = { date: '', tournament: '', category: '', branch: '', homeTeam: '', awayTeam: '', country: '' };

// --- SERVICES & UTILS ---
const STORAGE_KEY_REPORTS = 'handballRefereeReports';
const STORAGE_KEY_API_KEY = 'gemini-api-key';

const getReports = () => {
  try {
    const data = window.localStorage.getItem(STORAGE_KEY_REPORTS);
    return data ? JSON.parse(data) : [];
  } catch (error) { console.error("Error retrieving reports", error); return []; }
};
const saveReport = (newReport) => {
  const reports = getReports();
  const updatedReports = [newReport, ...reports];
  try {
    window.localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(updatedReports));
    return updatedReports;
  } catch (error) { console.error("Error saving report", error); return reports; }
};
const deleteReport = (id) => {
  let reports = getReports();
  const updatedReports = reports.filter(report => report.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY_REPORTS, JSON.stringify(updatedReports));
    return updatedReports;
  } catch (error) { console.error("Error deleting report", error); return reports; }
};

const generateRefereeAnalysis = async (apiKey, refereeName, matchDetails, personalityTraits, learningAttitudes, matchManagement, fitness) => {
    const genAI = await import('https://aistudiocdn.com/@google/genai@^1.28.0');
    const ai = new genAI.GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-pro';
    
    let prompt = `Analiza el perfil de un árbitro o pareja arbitral de handball, actuando como un analista experto. La respuesta debe estar en español.`;
    prompt += `\n\n<b>CONTEXTO:</b>`;
    if (matchDetails.date) prompt += `\n- <b>Fecha:</b> ${matchDetails.date}`;
    if (matchDetails.tournament) prompt += `\n- <b>Torneo:</b> ${matchDetails.tournament}`;
    if (matchDetails.category) prompt += `\n- <b>Categoría:</b> ${matchDetails.category}`;
    if (matchDetails.branch) prompt += `\n- <b>Rama:</b> ${matchDetails.branch}`;
    if (matchDetails.homeTeam && matchDetails.awayTeam) prompt += `\n- <b>Encuentro:</b> ${matchDetails.homeTeam} vs ${matchDetails.awayTeam}`;
    prompt += `\n\n<b>PERFIL ARBITRAL:</b>`;
    if (refereeName) prompt += `\n- <b>Nombre:</b> ${refereeName}`;
    if (matchDetails.country) prompt += `\n- <b>País:</b> ${matchDetails.country}`;
    if (personalityTraits.length > 0) prompt += `\n- <b>Personalidad:</b> ${personalityTraits.join(', ')}.`;
    if (learningAttitudes.length > 0) prompt += `\n- <b>Actitud:</b> ${learningAttitudes.join(', ')}.`;
    if (matchManagement.length > 0) prompt += `\n- <b>Bajo presión:</b> ${matchManagement.join(', ')}.`;
    if (fitness.length > 0) prompt += `\n- <b>Fitness:</b> ${fitness.join(', ')}.`;
    prompt += `\n\n<b>ANÁLISIS SOLICITADO:</b>`;
    prompt += `\nGenera un informe detallado y estructurado con los siguientes puntos:
1.  **Estilo de Arbitraje y Adaptación:** Describe su estilo y cómo podría adaptarse al partido.
2.  **Fortalezas Clave:** Enumera sus 3 puntos fuertes más probables.
3.  **Áreas de Mejora o Riesgos:** Identifica sus debilidades potenciales.
4.  **Recomendaciones para Equipos:** Ofrece consejos para comunicarse con este perfil.
5.  **Manejo de Momentos Críticos:** Analiza su comportamiento en situaciones polémicas.
6.  **Impacto del Fitness:** Explica cómo su condición física puede afectar su rendimiento.
Formatea la respuesta usando HTML simple (<b>, <ul>, <li>, <h4>) para fácil lectura.`;

    try {
        const response = await ai.models.generateContent({ model, contents: prompt });
        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to generate analysis from Gemini API.");
    }
};

const escapeCsvField = (field) => {
    if (typeof field !== 'string') field = String(field || '');
    if (/[",\n]/.test(field)) return `"${field.replace(/"/g, '""')}"`;
    return field;
};
const exportToCsv = (reports, filename) => {
    if (reports.length === 0) { alert("No hay datos para exportar."); return; }
    const headers = ['ID del Reporte', 'Fecha del Reporte', 'Nombre del Árbitro', 'Fecha del Partido', 'Torneo', 'Categoría', 'Rama', 'Equipo Local', 'Equipo Visitante', 'País de Árbitros', 'Rasgos de Personalidad', 'Actitudes de Aprendizaje', 'Manejo del Partido', 'Nivel de Fitness', 'Análisis de IA'];
    const rows = reports.map(r => [
        r.id, new Date(r.timestamp).toLocaleString(), r.refereeName, r.matchDetails.date,
        r.matchDetails.tournament, r.matchDetails.category, r.matchDetails.branch,
        r.matchDetails.homeTeam, r.matchDetails.awayTeam, r.matchDetails.country,
        r.personalityTraits.join(' | '), r.learningAttitudes.join(' | '),
        r.matchManagement.join(' | '), r.fitness.join(' | '),
        r.analysis.replace(/<[^>]*>?/gm, '')
    ].map(escapeCsvField).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    const bom = new Uint8Array([0xEF, 0xBB, 0xBF]);
    const blob = new Blob([bom, csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};


// --- COMPONENTS ---
const { useState, useEffect, useCallback, useMemo } = React;

const RefereeInput = ({ value, onChange }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-xl border border-slate-700">
    <label htmlFor="refereeName" className="block text-xl font-semibold mb-3 text-sky-300">Nombre del Árbitro o Pareja</label>
    <input id="refereeName" type="text" value={value} onChange={onChange} placeholder="Ej: Juan Pérez y Ana Gómez" className="w-full bg-slate-900/70 border border-slate-600 rounded-lg p-3 text-lg text-gray-200 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-colors" />
  </div>
);

const InputField = ({ id, label, value, placeholder, onChange }) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium mb-1 text-slate-400">{label}</label>
    <input id={id} name={id} type={id === 'date' ? 'date' : 'text'} value={value} onChange={onChange} placeholder={placeholder} className="w-full bg-slate-900/70 border border-slate-600 rounded-lg p-2 text-base text-gray-200 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 outline-none transition-colors" />
  </div>
);

const MatchDetailsInput = ({ details, onChange }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-xl border border-slate-700">
    <h2 className="text-xl font-semibold mb-4 text-sky-300">Detalles del Partido y Registro</h2>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <InputField id="date" label="Fecha" value={details.date} onChange={onChange} />
      <InputField id="tournament" label="Torneo" value={details.tournament} placeholder="Liga Nacional" onChange={onChange} />
      <InputField id="category" label="Categoría" value={details.category} placeholder="Adultos" onChange={onChange} />
      <div>
        <label htmlFor="branch" className="block text-sm font-medium mb-1 text-slate-400">Rama</label>
        <select id="branch" name="branch" value={details.branch} onChange={onChange} className="w-full bg-slate-900/70 border border-slate-600 rounded-lg p-2 text-base text-gray-200 focus:ring-1 focus:ring-sky-500 focus:border-sky-500 outline-none transition-colors">
          <option value="">Seleccionar...</option>
          <option value="Masculina">Masculina</option>
          <option value="Femenina">Femenina</option>
        </select>
      </div>
      <InputField id="homeTeam" label="Equipo Local" value={details.homeTeam} placeholder="Equipo A" onChange={onChange} />
      <InputField id="awayTeam" label="Equipo Visitante" value={details.awayTeam} placeholder="Equipo B" onChange={onChange} />
      <InputField id="country" label="País de Árbitros" value={details.country} placeholder="Argentina" onChange={onChange} />
    </div>
  </div>
);

const TraitSelector = ({ title, traits, selectedTraits, onTraitToggle }) => (
  <div className="bg-slate-800/50 backdrop-blur-sm p-6 rounded-xl border border-slate-700">
    <h2 className="text-2xl font-bold mb-6 text-cyan-300">{title}</h2>
    <div className="flex flex-wrap gap-3">
      {traits.map(trait => (
        <button key={trait} onClick={() => onTraitToggle(trait)} className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-all duration-200 ease-in-out transform hover:scale-105 ${selectedTraits.includes(trait) ? 'bg-sky-500 border-sky-400 text-white shadow-md' : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600 hover:border-slate-500'}`}>
          {trait}
        </button>
      ))}
    </div>
  </div>
);

const SummaryDisplay = ({ refereeName, matchDetails, personalityTraits, learningAttitudes, matchManagement, fitness, analysis, isLoading }) => {
  const [copyStatus, setCopyStatus] = useState('Copiar Reporte');
  const handleCopy = () => {
    const plainTextAnalysis = analysis.replace(/<[^>]*>?/gm, '');
    const detailsText = Object.entries(matchDetails).map(([key, value]) => value ? `${key}: ${value}` : null).filter(Boolean).join('\n');
    const traitsText = (title, items) => items.length > 0 ? `${title}:\n- ${items.join('\n- ')}\n` : '';
    const fullReport = `INFORME\nÁrbitro: ${refereeName}\n\nDETALLES\n${detailsText}\n\nSELECCIONES\n${traitsText('Personalidad', personalityTraits)}${traitsText('Actitud', learningAttitudes)}${traitsText('Manejo', matchManagement)}${traitsText('Fitness', fitness)}\nANÁLISIS IA\n${plainTextAnalysis}`.trim();
    navigator.clipboard.writeText(fullReport).then(() => {
      setCopyStatus('¡Copiado!');
      setTimeout(() => setCopyStatus('Copiar Reporte'), 2000);
    });
  };
  const renderList = (title, items) => {
    if (!items || items.length === 0) return null;
    return (
      <div>
        <h4 className="text-lg font-semibold text-sky-300 mb-2">{title}</h4>
        <ul className="flex flex-wrap gap-2">{items.map(item => <li key={item} className="bg-slate-700 px-3 py-1 rounded-full text-sm text-slate-200">{item}</li>)}</ul>
      </div>
    );
  };
   const renderMatchDetails = () => {
      const details = [
          {label: 'Fecha', value: matchDetails.date},
          {label: 'Torneo', value: matchDetails.tournament},
          {label: 'Categoría', value: matchDetails.category},
          {label: 'Rama', value: matchDetails.branch},
          {label: 'Encuentro', value: matchDetails.homeTeam && matchDetails.awayTeam ? `${matchDetails.homeTeam} vs ${matchDetails.awayTeam}` : ''},
          {label: 'País Árbitros', value: matchDetails.country},
      ].filter(d => d.value);

      if (details.length === 0) return null;

      return (
        <div>
            <h4 className="text-lg font-semibold text-sky-300 mb-2">Detalles del Registro</h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-sm">
                {details.map(d => (
                    <div key={d.label}>
                        <span className="font-semibold text-slate-400">{d.label}: </span>
                        <span className="text-slate-200">{d.value}</span>
                    </div>
                ))}
            </div>
        </div>
      );
  }

  return (
    <div className="mt-12 bg-gradient-to-br from-slate-800/60 to-slate-900/50 p-6 sm:p-8 rounded-2xl border border-slate-700 shadow-2xl printable-content">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
            <h3 className="text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-300 to-cyan-200">Análisis para {refereeName}</h3>
            {!isLoading && analysis && <div className="flex gap-2 no-print self-start sm:self-center"><button onClick={handleCopy} className="px-3 py-1.5 text-sm rounded-md bg-sky-600 hover:bg-sky-500">{copyStatus}</button><button onClick={() => window.print()} className="px-3 py-1.5 text-sm rounded-md bg-slate-600 hover:bg-slate-500">Imprimir/PDF</button></div>}
        </div>
        <div className="space-y-6 mb-8 border-b border-slate-700 pb-6">
            {renderMatchDetails()}
            {renderList('Rasgos de Personalidad', personalityTraits)}
            {renderList('Actitudes de Aprendizaje', learningAttitudes)}
            {renderList('Manejo del Partido', matchManagement)}
            {renderList('Nivel de Fitness', fitness)}
        </div>
        <div>
            <h4 className="text-xl font-bold text-cyan-300 mb-4">Resumen Generado por IA</h4>
            {isLoading && !analysis && <div className="space-y-4 animate-pulse"><div className="h-4 bg-slate-700 rounded w-3/4"></div><div className="h-4 bg-slate-700 rounded w-full"></div></div>}
            {analysis && <div className="prose prose-invert max-w-none prose-p:text-slate-300" dangerouslySetInnerHTML={{ __html: analysis }} />}
        </div>
    </div>
  );
};

const AnalysisHistory = ({ reports, onView, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const filteredReports = useMemo(() => {
    if (!searchTerm) return reports;
    return reports.filter(r => 
        r.refereeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (r.matchDetails.homeTeam && r.matchDetails.homeTeam.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (r.matchDetails.awayTeam && r.matchDetails.awayTeam.toLowerCase().includes(searchTerm.toLowerCase()))
    );
  }, [reports, searchTerm]);

  if (reports.length === 0) return null;
  
  return (
    <div className="bg-slate-800/50 p-6 sm:p-8 rounded-xl border border-slate-700">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
        <h3 className="text-3xl font-bold text-cyan-300">Historial</h3>
        <button onClick={() => exportToCsv(filteredReports, `reportes-arbitros-${new Date().toISOString().split('T')[0]}.csv`)} className="px-4 py-2 text-sm font-semibold rounded-md bg-green-600 hover:bg-green-500 transition-colors">Exportar a CSV</button>
      </div>
      <input type="text" placeholder="Buscar por árbitro o equipo..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full mb-4 bg-slate-900/70 border border-slate-600 rounded-lg p-3 focus:ring-2 focus:ring-sky-500 outline-none" />
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-700">
          <thead className="bg-slate-800"><tr><th className="px-6 py-3 text-left text-xs uppercase text-slate-300">Árbitro</th><th className="px-6 py-3 text-left text-xs uppercase text-slate-300">Encuentro</th><th className="px-6 py-3 text-left text-xs uppercase text-slate-300">Fecha</th><th className="relative px-6 py-3"></th></tr></thead>
          <tbody className="bg-slate-800/50 divide-y divide-slate-700">
            {filteredReports.map(r => (<tr key={r.id} className="hover:bg-slate-700/50"><td className="px-6 py-4 text-sm font-medium text-white">{r.refereeName}</td><td className="px-6 py-4 text-sm text-slate-300">{`${r.matchDetails.homeTeam || 'N/A'} vs ${r.matchDetails.awayTeam || 'N/A'}`}</td><td className="px-6 py-4 text-sm text-slate-400">{new Date(r.timestamp).toLocaleString()}</td><td className="px-6 py-4 text-right text-sm font-medium space-x-2"><button onClick={() => onView(r)} className="text-sky-400 hover:text-sky-300" title="Ver/Cargar Informe"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" viewBox="0 0 20 20" fill="currentColor"><path d="M10 12a2 2 0 100-4 2 2 0 000 4z" /><path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.022 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" /></svg></button><button onClick={() => onDelete(r.id)} className="text-red-500 hover:text-red-400" title="Eliminar Informe"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 inline-block" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 012 0v6a1 1 0 11-2 0V8z" clipRule="evenodd" /></svg></button></td></tr>))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// --- MAIN APP ---
const App = () => {
  const [apiKey, setApiKey] = useState(localStorage.getItem(STORAGE_KEY_API_KEY) || '');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [refereeName, setRefereeName] = useState('');
  const [matchDetails, setMatchDetails] = useState(INITIAL_MATCH_DETAILS);
  const [selectedPersonality, setSelectedPersonality] = useState([]);
  const [selectedLearning, setSelectedLearning] = useState([]);
  const [selectedManagement, setSelectedManagement] = useState([]);
  const [selectedFitness, setSelectedFitness] = useState([]);
  const [analysis, setAnalysis] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [reports, setReports] = useState([]);

  useEffect(() => setReports(getReports()), []);
  const handleApiKeySave = () => { localStorage.setItem(STORAGE_KEY_API_KEY, apiKeyInput); setApiKey(apiKeyInput); };
  const handleApiKeyClear = () => { localStorage.removeItem(STORAGE_KEY_API_KEY); setApiKey(''); setApiKeyInput(''); };
  const handleTraitToggle = (trait, list, setter) => setter(list.includes(trait) ? list.filter(t => t !== trait) : [...list, trait]);
  const handleMatchDetailsChange = e => { const { name, value } = e.target; setMatchDetails(prev => ({ ...prev, [name]: value })); };
  const isFormValid = () => refereeName.trim() !== '' && (selectedPersonality.length > 0 || selectedLearning.length > 0 || selectedManagement.length > 0 || selectedFitness.length > 0);
  const handleReset = useCallback(() => { setRefereeName(''); setMatchDetails(INITIAL_MATCH_DETAILS); setSelectedPersonality([]); setSelectedLearning([]); setSelectedManagement([]); setSelectedFitness([]); setAnalysis(''); setIsLoading(false); }, []);
  const handleGenerate = async () => {
    if (!isFormValid()) { alert("Introduce el nombre y al menos un rasgo."); return; }
    setIsLoading(true); setAnalysis('');
    try {
      const result = await generateRefereeAnalysis(apiKey, refereeName, matchDetails, selectedPersonality, selectedLearning, selectedManagement, selectedFitness);
      setAnalysis(result);
      const newReport = { id: crypto.randomUUID(), timestamp: new Date().toISOString(), refereeName, matchDetails, personalityTraits: selectedPersonality, learningAttitudes: selectedLearning, matchManagement: selectedManagement, fitness: selectedFitness, analysis: result };
      setReports(saveReport(newReport));
    } catch (error) { setAnalysis("<p class='text-red-400'>Error al generar el análisis. Verifica tu clave de API y la conexión a internet.</p>"); } finally { setIsLoading(false); }
  };
  const handleDeleteReport = useCallback(id => setReports(deleteReport(id)), []);
  const handleViewReport = useCallback(report => {
    setRefereeName(report.refereeName); setMatchDetails(report.matchDetails); setSelectedPersonality(report.personalityTraits);
    setSelectedLearning(report.learningAttitudes); setSelectedManagement(report.matchManagement); setSelectedFitness(report.fitness);
    setAnalysis(report.analysis); window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  
  if (!apiKey) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-3xl font-bold text-sky-300 mb-4">Configuración Requerida</h1>
          <p className="text-slate-400 mb-6">Para usar esta aplicación, necesitas una clave de API de Google AI Studio.</p>
          <input type="password" value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} placeholder="Pega tu clave de API aquí" className="w-full bg-slate-800 border border-slate-600 rounded-lg p-3 mb-4 text-lg text-gray-200 focus:ring-2 focus:ring-sky-500 outline-none transition-colors" />
          <button onClick={handleApiKeySave} disabled={!apiKeyInput.trim()} className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg text-lg transition-all duration-200">Guardar y Continuar</button>
          <p className="text-xs text-slate-500 mt-4">La clave se guardará de forma segura en tu navegador.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 p-4 sm:p-6 lg:p-8 print-only-container">
      <main className="max-w-7xl mx-auto">
        <header className="text-center my-8 no-print flex justify-between items-center">
          <div className="w-24"></div>
          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-cyan-300">Analizador de Perfil de Árbitros</h1>
            <p className="mt-4 text-lg text-slate-400">Genera un análisis de perfil detallado con IA.</p>
          </div>
          <button onClick={handleApiKeyClear} className="text-xs text-slate-500 hover:text-slate-300 w-24">Cambiar API Key</button>
        </header>
        <div className="space-y-8 no-print">
          <RefereeInput value={refereeName} onChange={(e) => setRefereeName(e.target.value)} />
          <MatchDetailsInput details={matchDetails} onChange={handleMatchDetailsChange} />
          <TraitSelector title="Rasgos de Personalidad" traits={PERSONALITY_TRAITS} selectedTraits={selectedPersonality} onTraitToggle={(trait) => handleTraitToggle(trait, selectedPersonality, setSelectedPersonality)} />
          <TraitSelector title="Actitudes de Aprendizaje" traits={LEARNING_ATTITUDES} selectedTraits={selectedLearning} onTraitToggle={(trait) => handleTraitToggle(trait, selectedLearning, setSelectedLearning)} />
          <TraitSelector title="Manejo del Partido" traits={MATCH_MANAGEMENT_TRAITS} selectedTraits={selectedManagement} onTraitToggle={(trait) => handleTraitToggle(trait, selectedManagement, setSelectedManagement)} />
          <TraitSelector title="Nivel de Fitness" traits={FITNESS_LEVELS} selectedTraits={selectedFitness} onTraitToggle={(trait) => handleTraitToggle(trait, selectedFitness, setSelectedFitness)} />
        </div>
        <div className="mt-10 flex justify-center items-center gap-4 no-print">
          <button onClick={handleGenerate} disabled={isLoading || !isFormValid()} className="bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-lg text-lg">
            {isLoading ? 'Generando...' : 'Generar Análisis'}
          </button>
          <button onClick={handleReset} disabled={isLoading} className="bg-slate-600 hover:bg-slate-500 text-white font-bold py-3 px-8 rounded-lg text-lg">Limpiar</button>
        </div>
        {(analysis || isLoading) && <SummaryDisplay refereeName={refereeName} matchDetails={matchDetails} personalityTraits={selectedPersonality} learningAttitudes={selectedLearning} matchManagement={selectedManagement} fitness={selectedFitness} analysis={analysis} isLoading={isLoading} />}
        <div className="mt-16 no-print"><AnalysisHistory reports={reports} onView={handleViewReport} onDelete={handleDeleteReport} /></div>
      </main>
    </div>
  );
};

ReactDOM.createRoot(document.getElementById('root')).render(<App />);