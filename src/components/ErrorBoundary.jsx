import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[experience error]', error, info);
  }

  render() {
    if (this.state.error) {
      return <Fallback message={this.state.error.message} />;
    }
    return this.props.children;
  }
}

export function Fallback({ message }) {
  return (
    <div className="fallback" role="alert">
      <p className="eyebrow">
        <span className="eyebrow__index">!</span>
        <span className="eyebrow__line" aria-hidden="true" />
        <span className="eyebrow__label">Signal lost</span>
      </p>
      <h1 className="fallback__title">The Forgotten Planet</h1>
      <p className="fallback__text">
        The experience could not be rendered. A browser with WebGL support is required.
      </p>
      {message ? <p className="fallback__detail">{message}</p> : null}
    </div>
  );
}
