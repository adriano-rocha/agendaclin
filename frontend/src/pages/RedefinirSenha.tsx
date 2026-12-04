import { useState, useEffect } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function RedefinirSenha() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [tokenValido, setTokenValido] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!token) {
      setTokenValido(false);
      toast.error('Token não informado.');
    }
  }, [token]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!token) return;
    if (novaSenha !== confirmarSenha) { toast.error('As senhas não coincidem.'); return; }
    if (novaSenha.length < 6) { toast.error('A senha deve ter no mínimo 6 caracteres.'); return; }
    setCarregando(true);
    try {
      await api.post('/auth/redefinir-senha', { token, novaSenha });
      toast.success('Senha redefinida com sucesso!');
      navigate('/login');
    } catch (erro: any) {
      const msg = erro.response?.data?.erro || 'Erro ao redefinir senha. Token pode ter expirado.';
      toast.error(msg);
      setTokenValido(false);
    } finally { setCarregando(false); }
  }

  if (!tokenValido) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm bg-white border border-gray-200 rounded-lg shadow-sm p-6 text-center">
          <Link to="/login" className="inline-flex items-center text-gray-500 hover:text-gray-700 mb-4"><ArrowLeft size={18} className="mr-1" />Voltar</Link>
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 text-red-600 mb-4"><Lock size={24} /></div>
          <h1 className="text-2xl font-bold text-gray-900">Link inválido ou expirado</h1>
          <p className="text-sm text-gray-600 mt-2">Este link de recuperação não é mais válido. Solicite um novo.</p>
          <button onClick={() => navigate('/esqueci-senha')} className="mt-4 text-blue-600 font-medium hover:underline">Solicitar novo link</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm bg-white border border-gray-200 rounded-lg shadow-sm p-6">
        <Link
          to="/login"
          className="inline-flex items-center text-gray-500 hover:text-gray-700 mb-4"
        >
          <ArrowLeft size={18} className="mr-1" />
          Voltar
        </Link>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 text-blue-600 mb-4">
            <Lock size={24} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Nova senha</h1>
          <p className="text-sm text-gray-600 mt-2">
            Digite sua nova senha abaixo.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1">Nova senha</span>
            <div className="relative">
              <input
                id="novaSenha"
                type={mostrarSenha ? 'text' : 'password'}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                required
                minLength={6}
                className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 text-sm text-gray-700"
                placeholder="Mínimo 6 caracteres"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((valor) => !valor)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <label className="block">
            <span className="block text-sm font-medium text-gray-700 mb-1">Confirmar nova senha</span>
            <div className="relative">
              <input
                id="confirmarSenha"
                type={mostrarSenha ? 'text' : 'password'}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                required
                minLength={6}
                className="w-full border border-gray-300 rounded-md px-3 py-2 pr-10 text-sm text-gray-700"
                placeholder="Confirme a senha"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((valor) => !valor)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
              >
                {mostrarSenha ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-blue-600 text-white font-medium py-2.5 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {carregando ? 'Redefinindo...' : 'Redefinir senha'}
          </button>
        </form>

        <p className="text-sm text-gray-600 text-center mt-4">
          <Link to="/login" className="text-blue-600 font-medium hover:underline">
            Voltar para o login
          </Link>
        </p>
      </div>
    </div>
  );
}
