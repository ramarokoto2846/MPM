import { FaProjectDiagram } from 'react-icons/fa';

const Header = () => {
    return (
        <header className="bg-gray-800 text-white shadow-lg">
            <div className="container mx-auto px-6 py-4">
                <div className="flex items-center gap-3">
                    <FaProjectDiagram className="text-3xl text-blue-400" />
                    <div>
                        <h1 className="text-2xl font-bold">Ordonnancement des tâches - MPM</h1>
                        <p className="text-sm text-gray-400">Méthode des Potentiels Metra</p>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
