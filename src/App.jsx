import { useState, useEffect, useRef } from 'react'
import ReactMarkdown from 'react-markdown'
import { Mic, MicOff, Activity, ShieldAlert, CheckCircle2, Loader2 } from 'lucide-react'
import './App.css'

function App() {

    const [isListening, setIsListening] = useState(false)
    const [transcript, setTranscript] = useState('')
    const [aiResponse, setAiResponse] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [isConnected, setIsConnected] = useState(false)

    const socketRef = useRef(null)
    const recognitionRef = useRef(null)
    const voicesRef = useRef([])

    useEffect(() => {
        connectWebSocket()
        setupSpeech()
        loadVoices()

        return () => socketRef.current?.close()
    }, [])

    // ---------------------------
    // Load Voices
    // ---------------------------
    const loadVoices = () => {
        const load = () => {
            voicesRef.current = window.speechSynthesis.getVoices()
        }

        load()
        window.speechSynthesis.onvoiceschanged = load
    }

    // ---------------------------
    // Clean Markdown for Speech
    // ---------------------------
    const cleanForSpeech = (text) => {

        return text
            .replace(/#{1,6}\s?/g, '') // remove markdown headings
            .replace(/\*\*(.*?)\*\*/g, '$1') // remove bold
            .replace(/\*(.*?)\*/g, '$1') // remove italic
            .replace(/`/g, '') // remove code marks
            .replace(/-\s/g, '') // remove bullets
            .replace(/\n+/g, '. ') // convert line breaks to pauses
            .replace(/Assessment/g, 'Assessment:')
            .replace(/Immediate Actions/g, 'Immediate actions:')
            .replace(/Medical Red Flags/g, 'Medical warning signs:')
    }

    // ---------------------------
    // WebSocket Connection
    // ---------------------------
    const connectWebSocket = () => {

        socketRef.current = new WebSocket("ws://127.0.0.1:8000/ws")

        socketRef.current.onopen = () => setIsConnected(true)

        socketRef.current.onmessage = (event) => {

            setAiResponse(event.data)
            setIsLoading(false)

            const cleanText = cleanForSpeech(event.data)

            speak(cleanText)
        }

        socketRef.current.onclose = () => {

            setIsConnected(false)

            setTimeout(connectWebSocket, 3000)
        }
    }

    // ---------------------------
    // Speech Recognition
    // ---------------------------
    const setupSpeech = () => {

        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition

        if (SpeechRecognition) {

            recognitionRef.current = new SpeechRecognition()

            recognitionRef.current.lang = 'en-US'

            recognitionRef.current.onresult = (event) => {

                const text = event.results[0][0].transcript

                setTranscript(text)
                setIsListening(false)
                setIsLoading(true)

                socketRef.current.send(text)
            }

            recognitionRef.current.onerror = () => setIsListening(false)
            recognitionRef.current.onend = () => setIsListening(false)
        }
    }

    // ---------------------------
    // Toggle Listening
    // ---------------------------
    const toggleListening = () => {

        if (isListening) {

            recognitionRef.current?.stop()

        } else {

            setTranscript('')
            setAiResponse('')

            recognitionRef.current?.start()

            setIsListening(true)
        }
    }

    // ---------------------------
    // Speak Response
    // ---------------------------
    const speak = (text) => {

        window.speechSynthesis.cancel()

        const speech = new SpeechSynthesisUtterance(text)

        const voices = voicesRef.current

        const femaleVoice =
            voices.find(v => v.name.toLowerCase().includes("female")) ||
            voices.find(v => v.name.toLowerCase().includes("woman")) ||
            voices.find(v => v.name.includes("Google UK English Female")) ||
            voices.find(v => v.name.includes("Microsoft Zira")) ||
            voices.find(v => v.name.includes("Samantha")) ||
            voices[0]

        if (femaleVoice) {
            speech.voice = femaleVoice
        }

        speech.rate = 0.95
        speech.pitch = 1.1
        speech.volume = 1

        window.speechSynthesis.speak(speech)
    }

    return (

        <div className="app-container">

            <nav className="navbar">

                <div className="logo">
                    <Activity className="logo-icon" />
                    <span>Aether<span>Med</span></span>
                </div>

                <div className={`status-pill ${isConnected ? 'active' : 'inactive'}`}>
                    <div className="dot"></div>
                    {isConnected ? 'System Ready' : 'Connecting...'}
                </div>

            </nav>

            <main className="main-content">

                <div className={`hero-card ${transcript || aiResponse ? 'mini' : ''}`}>

                    <h1>
                        How are you feeling <span>today?</span>
                    </h1>

                    <p>
                        Describe your symptoms and our AI will provide immediate guidance.
                    </p>

                </div>

                <div className="interaction-hub">

                    <button
                        className={`voice-trigger ${isListening ? 'is-listening' : ''}`}
                        onClick={toggleListening}
                        disabled={!isConnected || isLoading}
                    >

                        <div className="pulse-layer"></div>

                        {isListening ? <MicOff /> : <Mic />}

                    </button>

                    <p className="hint">
                        {isListening ? "Listening to you..." : "Tap to Speak"}
                    </p>

                </div>

                <div className="results-container">

                    {transcript && (

                        <div className="speech-bubble user fade-in">

                            <span className="label">Your Description</span>

                            <p>{transcript}</p>

                        </div>

                    )}

                    {isLoading && (

                        <div className="loading-card slide-up">

                            <Loader2 className="spinner" />

                            <span>Analyzing symptoms...</span>

                        </div>

                    )}

                    {aiResponse && !isLoading && (

                        <div className="ai-report slide-up">

                            <div className="report-header">

                                <ShieldAlert className="report-icon" />

                                <span>Medical Insights</span>

                            </div>

                            <div className="markdown-content">

                                <ReactMarkdown>{aiResponse}</ReactMarkdown>

                            </div>

                            <div className="disclaimer">

                                <CheckCircle2 className="disc-icon" />

                                This is AI-generated advice. Please consult a doctor for serious concerns.

                            </div>

                        </div>

                    )}

                </div>

            </main>

        </div>
    )
}

export default App