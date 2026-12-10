import { Component } from "react";

// Catches any render error inside the 3D hero (e.g. a WebGL context
// that dies after the initial check) and swaps in the static image.
class HeroErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (typeof console !== "undefined") {
      console.warn("3D hero failed, showing static image instead.", error);
    }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default HeroErrorBoundary;
