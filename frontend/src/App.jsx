import { useState, useEffect, useCallback } from 'react';
import { getProjets } from './services/api';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import OngletProjets from './components/OngletProjets';
import OngletTaches from './components/OngletTaches';
import OngletDependances from './components/OngletDependances';
import { FaFolderOpen, FaTasks, FaLink } from 'react-icons/fa';

function App() {
    const [activeTab, setActiveTab] = useState('projets');
    const [projets, setProjets] = useState([]);
    const [projetActif, setProjetActif] = useState(null);
    const [refreshKey, setRefreshKey] = useState(0);

    const chargerProjets = useCallback(async () => {
        try {
            const response = await getProjets();
            setProjets(response.data);
            if (response.data.length > 0 && !projetActif) {
                setProjetActif(response.data[0]);
            } else if (response.data.length === 0) {
                setProjetActif(null);
            }
        } catch (error) {
            console.error('Erreur chargement projets:', error);
        }
    }, [projetActif]);

    useEffect(() => {
        chargerProjets();
    }, [chargerProjets, refreshKey]);

    const handleProjetChange = (projet) => {
        setProjetActif(projet);
    };

    const handleDataChanged = () => {
        setRefreshKey(prev => prev + 1);
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <Header />
            <div className="flex h-[calc(100vh-73px)]">
                <Sidebar 
                    projets={projets}
                    projetActif={projetActif}
                    onProjetChange={handleProjetChange}
                    onProjetCree={handleDataChanged}
                />
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="bg-white border-b border-gray-200 px-6 flex gap-1">
                        <button
                            onClick={() => setActiveTab('projets')}
                            className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${
                                activeTab === 'projets' 
                                    ? 'text-blue-600 border-b-2 border-blue-600' 
                                    : 'text-gray-600 hover:text-blue-600'
                            }`}
                        >
                            <FaFolderOpen /> Projets
                        </button>
                        <button
                            onClick={() => setActiveTab('taches')}
                            disabled={!projetActif}
                            className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${
                                !projetActif ? 'text-gray-400 cursor-not-allowed' :
                                activeTab === 'taches' 
                                    ? 'text-blue-600 border-b-2 border-blue-600' 
                                    : 'text-gray-600 hover:text-blue-600'
                            }`}
                        >
                            <FaTasks /> Tâches
                        </button>
                        <button
                            onClick={() => setActiveTab('dependances')}
                            disabled={!projetActif}
                            className={`flex items-center gap-2 px-4 py-3 font-medium transition-colors ${
                                !projetActif ? 'text-gray-400 cursor-not-allowed' :
                                activeTab === 'dependances' 
                                    ? 'text-blue-600 border-b-2 border-blue-600' 
                                    : 'text-gray-600 hover:text-blue-600'
                            }`}
                        >
                            <FaLink /> Dépendances
                        </button>
                    </div>
                    <div className="flex-1 overflow-y-auto p-6">
                        {activeTab === 'projets' && (
                            <OngletProjets 
                                projets={projets}
                                onProjetCree={handleDataChanged}
                            />
                        )}
                        {activeTab === 'taches' && projetActif && (
                            <OngletTaches 
                                projet={projetActif}
                                onTacheModifiee={handleDataChanged}
                            />
                        )}
                        {activeTab === 'dependances' && projetActif && (
                            <OngletDependances 
                                projet={projetActif}
                                onDependanceModifiee={handleDataChanged}
                            />
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default App;
