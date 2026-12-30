import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallbackSrc: string;
  alt: string;
}

interface State {
  hasError: boolean;
}

export class SceneErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch() {
    // WebGL unavailable or crashed — render crisp key-art fallback silently
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="relative h-full w-full overflow-hidden bg-[#050712]">
          <img
            src={this.props.fallbackSrc}
            alt={this.props.alt}
            className="h-full w-full object-cover object-center opacity-85"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050712] via-[#050712]/25 to-[#050712]/50" />
        </div>
      );
    }

    return this.props.children;
  }
}
