import { useState } from 'react';
import { calculerMPM, deleteProjet } from '../services/api';
import { FaCalculator, FaTrash, FaChartLine } from 'react-icons/fa';
import Swal from 'sweetalert2';
import GraphMPM from './GraphMPM';

const OngletProjets = ({ projets, onProjetCree }) => {
    const [calculEnCours, setCalculEnCours] = useState({});
    const [resultatsProjet, setResultatsProjet] = useState({});
    const [showGraph, setShowGraph] = useState(null);

    const handleCalculer = async (projetId, projetNom) => {
        setCalculEnCours({ ...calculEnCours, [projetId]: true });
        try {
            const response = await calculerMPM(projetId);
            setResultatsProjet({ 
                ...resultatsProjet, 
                [projetId]: response.data 
            });
            Swal.fire({
                title: '✅ Ordonnancement calculé',
                html: `Durée totale: <strong>${response.data.resultats.duree_totale} jours</strong><br/>
                       Chemin critique: <strong>${response.data.resultats.chemin_critique.join(' → ')}</strong>`,
                icon: 'success'
            });
            if (onProjetCree) onProjetCree();
        } catch (error) {
            Swal.fire('Erreur', error.response?.data?.error || 'Vérifiez que vous avez des tâches', 'error');
        }
        setCalculEnCours({ ...calculEnCours, [projetId]: false });
    };

    const handleSupprimer = async (projetId, projetNom) => {
        const result = await Swal.fire({
            title: 'Confirmation',
            text: `Supprimer le projet "${projetNom}" ?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Oui, supprimer'
        });
        
        if (result.isConfirmed) {
            try {
                await deleteProjet(projetId);
                Swal.fire('Supprimé', 'Projet supprimé avec succès', 'success');
                if (onProjetCree) onProjetCree();
            } catch (error) {
                Swal.fire('Erreur', 'Erreur lors de la suppression', 'error');
            }
        }
    };

    return (
        <div className="space-y-4">
            {projets.length === 0 ? (
                <div className="card text-center text-gray-500">
                    <FaChartLine className="text-6xl mx-auto mb-3 text-gray-300" />
                    <p>Aucun projet. Créez votre premier projet dans la barre latérale.</p>
                </div>
            ) : (
                projets.map(projet => (
                    <div key={projet.id} className="card">
                        <h3 className="text-xl font-bold mb-3">{projet.nom}</h3>
                        <p className="text-gray-600 mb-2">
                            <span className="font-medium">Description:</span> {projet.description || '—'}
                        </p>
                        <div className="flex gap-4 text-sm text-gray-500 mb-4">
                            <span>📅 {new Date(projet.date_creation).toLocaleDateString()}</span>
                            <span>📊 {projet.nb_taches || 0} tâches</span>
                            <span>🏷️ {projet.statut}</span>
                        </div>
                        
                        {projet.duree_totale && (
                            <div className="bg-green-50 border border-green-200 rounded-lg p-3 mb-4">
                                <div className="flex items-center gap-2 text-green-800">
                                    <FaChartLine />
                                    <span className="font-medium">Résultats MPM</span>
                                </div>
                                <div className="mt-1 text-sm">
                                    Durée totale: <strong>{projet.duree_totale} jours</strong><br />
                                    Chemin critique: <strong>{projet.chemin_critique || '—'}</strong>
                                </div>
                            </div>
                        )}
                        
                        {resultatsProjet[projet.id] && showGraph === projet.id && (
                            <div className="mb-4">
                                <GraphMPM schedule={resultatsProjet[projet.id]} />
                            </div>
                        )}
                        
                        <div className="flex gap-3">
                            <button 
                                className="btn-primary flex items-center gap-2"
                                onClick={() => handleCalculer(projet.id, projet.nom)}
                                disabled={calculEnCours[projet.id]}
                            >
                                <FaCalculator /> {calculEnCours[projet.id] ? 'Calcul...' : 'Calculer MPM'}
                            </button>
                            {resultatsProjet[projet.id] && (
                                <button 
                                    className="btn-secondary flex items-center gap-2"
                                    onClick={() => setShowGraph(showGraph === projet.id ? null : projet.id)}
                                >
                                    <FaChartLine /> {showGraph === projet.id ? 'Masquer' : 'Voir'} le graphe
                                </button>
                            )}
                            <button 
                                className="btn-danger flex items-center gap-2"
                                onClick={() => handleSupprimer(projet.id, projet.nom)}
                            >
                                <FaTrash /> Supprimer
                            </button>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
};

export default OngletProjets;
