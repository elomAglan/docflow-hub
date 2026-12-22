import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
  children: ReactNode;
  /** Change de valeur (ex. la route) pour réinitialiser l'erreur. */
  resetKey?: unknown;
}

interface State {
  error: Error | null;
}

/** Empêche une erreur dans une page de faire disparaître toute l'application. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error("Erreur d'affichage :", error, info.componentStack);
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;

    // Après un déploiement, les anciens fichiers de page n'existent plus : un rechargement suffit.
    const isChunkError = /dynamically imported module|Loading chunk|Importing a module script failed/i.test(
      this.state.error.message,
    );

    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center" role="alert">
        <AlertTriangle className="h-10 w-10 text-amber-500" aria-hidden />
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {isChunkError ? "Une nouvelle version est disponible" : "Cette page a rencontré un problème"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {isChunkError ? "Rechargez la page pour continuer." : "Réessayez ou revenez à l'accueil."}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Recharger
          </button>
          <a href="/" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Accueil
          </a>
        </div>
      </div>
    );
  }
}
