import { Link } from "react-router-dom";
import { Eye, Zap, Volume2, Shield, ArrowRight } from "lucide-react";

export default function Index() {
  return (
    <div className="min-h-screen bg-white text-black">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white border-b-2 border-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Eye className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold text-black">Vision Narrator</h1>
          </div>
          <Link
            to="/camera"
            className="bg-primary text-white px-6 py-2 rounded-lg font-bold hover:brightness-110 transition-all text-lg border-2 border-primary"
          >
            Start Now
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl sm:text-6xl font-bold text-black mb-6 leading-tight">
            See the World Through AI
          </h2>
          <p className="text-xl sm:text-2xl text-black mb-8 font-semibold">
            Real-time visual narration for blind and visually impaired users
          </p>
          <p className="text-lg text-black mb-12 max-w-2xl mx-auto">
            Our AI-powered vision system uses advanced object detection and pose recognition to describe your surroundings in clear, natural language.
          </p>
          <Link
            to="/camera"
            className="inline-flex items-center gap-3 bg-primary text-white px-8 py-4 rounded-xl font-bold text-xl hover:brightness-110 transition-all border-2 border-primary"
          >
            Launch Camera
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50 border-y-2 border-black">
        <div className="max-w-6xl mx-auto">
          <h3 className="text-4xl font-bold text-black text-center mb-16">
            Powerful Features
          </h3>
          <div className="grid md:grid-cols-2 gap-8">
            {/* Feature 1 */}
            <div className="bg-white p-8 rounded-xl border-2 border-black">
              <Eye className="w-12 h-12 text-primary mb-4" />
              <h4 className="text-2xl font-bold text-black mb-3">
                Object Detection
              </h4>
              <p className="text-black font-semibold">
                Real-time identification of people, chairs, tables, doors, vehicles, and obstacles using YOLOv8.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-white p-8 rounded-xl border-2 border-black">
              <Volume2 className="w-12 h-12 text-primary mb-4" />
              <h4 className="text-2xl font-bold text-black mb-3">
                Voice Narration
              </h4>
              <p className="text-black font-semibold">
                Clear, concise audio descriptions of your surroundings in natural human-friendly language.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-white p-8 rounded-xl border-2 border-black">
              <Zap className="w-12 h-12 text-primary mb-4" />
              <h4 className="text-2xl font-bold text-black mb-3">
                Activity Recognition
              </h4>
              <p className="text-black font-semibold">
                Detect walking, standing, sitting, waving, and hand movements using advanced pose detection.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-white p-8 rounded-xl border-2 border-black">
              <Shield className="w-12 h-12 text-primary mb-4" />
              <h4 className="text-2xl font-bold text-black mb-3">
                Safety First
              </h4>
              <p className="text-black font-semibold">
                Prioritizes critical safety alerts about nearby obstacles and hazards.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto">
          <h3 className="text-4xl font-bold text-black text-center mb-16">
            How It Works
          </h3>
          <div className="space-y-8">
            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary text-white font-bold text-lg">
                  1
                </div>
              </div>
              <div>
                <h4 className="text-xl font-bold text-black mb-2">
                  Enable Your Camera
                </h4>
                <p className="text-black font-semibold">
                  Click "Start Camera" to grant browser access to your webcam. Works on any device with a camera.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary text-white font-bold text-lg">
                  2
                </div>
              </div>
              <div>
                <h4 className="text-xl font-bold text-black mb-2">
                  Real-time Analysis
                </h4>
                <p className="text-black font-semibold">
                  Our AI analyzes video frames, detecting objects and recognizing activities in your surroundings.
                </p>
              </div>
            </div>

            <div className="flex gap-6 items-start">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-primary text-white font-bold text-lg">
                  3
                </div>
              </div>
              <div>
                <h4 className="text-xl font-bold text-black mb-2">
                  Hear Your Environment
                </h4>
                <p className="text-black font-semibold">
                  Listen to clear audio descriptions of what's happening around you, with priority on safety alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-primary border-y-2 border-primary">
        <div className="max-w-4xl mx-auto text-center">
          <h3 className="text-4xl font-bold text-white mb-6">
            Ready to See Better?
          </h3>
          <p className="text-xl text-white mb-8 font-semibold">
            Start experiencing your environment with AI-powered vision narration
          </p>
          <Link
            to="/camera"
            className="inline-flex items-center gap-3 bg-white text-primary px-8 py-4 rounded-xl font-bold text-xl hover:bg-gray-100 transition-all border-2 border-white"
          >
            Launch Camera Now
            <ArrowRight className="w-6 h-6" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-black text-white py-8 px-4 sm:px-6 lg:px-8 border-t-2 border-black">
        <div className="max-w-6xl mx-auto text-center">
          <p className="font-bold text-lg mb-2">Vision Narrator</p>
          <p className="font-semibold">
            Empowering visually impaired users with AI-powered environmental awareness
          </p>
          <p className="mt-4 text-sm font-semibold opacity-75">
            © 2024 Vision Narrator. Built with accessibility at its core.
          </p>
        </div>
      </footer>
    </div>
  );
}
