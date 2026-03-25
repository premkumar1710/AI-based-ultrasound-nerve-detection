"use client";

import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Copy, UploadCloud, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

// API Response type
interface PredictionResult {
    nerve_type: string;
    confidence: number;
    bounding_box: [number, number, number, number];
    polygon_mask: [number, number][];
}

interface PredictionResponse {
    status: string;
    result: PredictionResult;
}

export default function Dashboard() {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);

    // Create object URL when image changes to show in Canvas
    useEffect(() => {
        if (imageFile) {
            const url = URL.createObjectURL(imageFile);
            setImagePreviewUrl(url);
            return () => URL.revokeObjectURL(url);
        } else {
            setImagePreviewUrl(null);
        }
    }, [imageFile]);

    // Mutation for sending image to API
    const mutation = useMutation({
        mutationFn: async (file: File): Promise<PredictionResponse> => {
            const formData = new FormData();
            formData.append("image", file);
            const res = await fetch("http://localhost:8000/api/predict", {
                method: "POST",
                body: formData,
            });
            if (!res.ok) {
                throw new Error("Network response was not ok");
            }
            return res.json();
        },
    });

    const onDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (file.type.startsWith("image/")) {
                setImageFile(file);
                mutation.mutate(file);
            }
        }
    }, [mutation]);

    const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            setImageFile(file);
            mutation.mutate(file);
        }
    };

    return (
        <div className="flex flex-col md:flex-row h-screen w-full bg-slate-50 dark:bg-slate-950">
            {/* Main Content Area */}
            <div className="flex-1 flex justify-center items-center p-6 lg:p-10 overflow-hidden relative">
                <div className="max-w-4xl w-full h-full flex flex-col items-center justify-center p-4">

                    <div className="mb-6 text-center w-full">
                        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl text-left">
                            Ultrasound Anomaly Analysis
                        </h1>
                        <p className="mt-2 text-lg text-slate-600 dark:text-slate-400 text-left">
                            Upload DICOM or PNG images for real-time nerve detection.
                        </p>
                    </div>

                    <div className="w-full bg-white dark:bg-slate-900 rounded-3xl shadow-xl flex flex-col justify-center items-center overflow-hidden border border-slate-200 dark:border-slate-800" style={{ height: "60vh" }}>
                        {!imagePreviewUrl ? (
                            <div
                                className="w-full h-full flex flex-col justify-center items-center border-[3px] border-dashed border-slate-200 dark:border-slate-800 hover:border-primary/50 transition-colors bg-slate-50 dark:bg-slate-950 cursor-pointer"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={onDrop}
                                onClick={() => document.getElementById('file-upload')?.click()}
                            >
                                <div className="p-4 bg-primary/10 rounded-full mb-4">
                                    <UploadCloud className="w-12 h-12 text-primary" />
                                </div>
                                <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300">Drag & Drop Ultrasound Image</h3>
                                <p className="text-slate-500 mt-2 text-center max-w-sm">Support for generic PNG/JPEG preview, simulates DICOM parsing underlying.</p>
                                <input
                                    type="file"
                                    id="file-upload"
                                    className="hidden"
                                    accept="image/png, image/jpeg"
                                    onChange={onFileSelect}
                                />
                                <Button className="mt-6 font-semibold" onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById('file-upload')?.click();
                                }}>
                                    Browse Files
                                </Button>
                            </div>
                        ) : (
                            <div className="relative w-full h-full flex items-center justify-center bg-black">
                                <CanvasViewer
                                    imageUrl={imagePreviewUrl}
                                    prediction={mutation.data?.result}
                                />

                                {mutation.isPending && (
                                    <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white z-10 transition-opacity">
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mb-4"></div>
                                        <p className="font-medium animate-pulse">Running NerveScan AI Inference...</p>
                                    </div>
                                )}

                                <Button
                                    variant="secondary"
                                    className="absolute top-4 right-4 z-20 shadow-lg font-medium"
                                    onClick={() => {
                                        setImageFile(null);
                                        mutation.reset();
                                    }}
                                >
                                    Clear Scan
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Sidebar Classification Panel */}
            <div className="w-full md:w-96 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 p-6 flex flex-col shadow-2xl z-10 h-100 flex-shrink-0">
                <div className="flex items-center space-x-3 mb-8">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-lg">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-4l-3 9L9 3l-3 9H2" /></svg>
                    </div>
                    <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600">NerveScan AI</h2>
                </div>

                <div className="flex-1 overflow-y-auto pr-2">
                    {mutation.isIdle && (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                            <AlertCircle className="w-12 h-12 opacity-20" />
                            <p className="text-center font-medium">Awaiting image upload to generate classification report.</p>
                        </div>
                    )}

                    {mutation.isPending && (
                        <div className="space-y-4">
                            <div className="h-24 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl"></div>
                            <div className="h-48 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl"></div>
                            <div className="h-32 bg-slate-100 dark:bg-slate-800 animate-pulse rounded-xl"></div>
                        </div>
                    )}

                    {mutation.isSuccess && mutation.data && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-900/50 shadow-sm relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1 h-full bg-green-500"></div>
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-green-800 dark:text-green-400 text-sm font-bold uppercase tracking-wider">Detection Status</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="font-semibold text-lg text-slate-900 dark:text-slate-100">Anomaly Detected</p>
                                </CardContent>
                            </Card>

                            <Card className="shadow-sm">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-blue-800 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">Classification</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex justify-between items-end">
                                        <div>
                                            <p className="text-sm text-slate-500 mb-1">Target</p>
                                            <h3 className="text-3xl font-bold text-slate-900 dark:text-white">
                                                {mutation.data.result.nerve_type} Nerve
                                            </h3>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="shadow-sm">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-blue-800 dark:text-blue-400 text-sm font-bold uppercase tracking-wider">Confidence Score</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-end space-x-2">
                                        <span className="text-4xl font-extrabold tracking-tighter text-slate-900 dark:text-white">
                                            {(mutation.data.result.confidence * 100).toFixed(1)}%
                                        </span>
                                    </div>
                                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 mt-4 overflow-hidden">
                                        <div
                                            className="bg-blue-600 dark:bg-blue-500 h-3 rounded-full transition-all duration-1000 ease-out"
                                            style={{ width: `${mutation.data.result.confidence * 100}%` }}
                                        ></div>
                                    </div>
                                </CardContent>
                            </Card>

                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                                <h4 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">Bounding Coordinates</h4>
                                <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-lg font-mono text-sm text-slate-600 dark:text-slate-400 break-all border border-slate-200 dark:border-slate-800 relative group">
                                    <div className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button size="icon" variant="ghost" className="h-8 w-8">
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                    </div>
                                    [{mutation.data.result.bounding_box.join(", ")}]
                                </div>
                            </div>
                        </div>
                    )}

                    {mutation.isError && (
                        <Card className="border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900/50 shadow-sm mt-4">
                            <CardHeader>
                                <CardTitle className="text-red-800 dark:text-red-400 flex items-center gap-2">
                                    <AlertCircle className="w-5 h-5" /> Error
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-red-800 dark:text-red-400 text-sm">Failed to connect to the prediction server. Ensure the backend is running.</p>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}

// Canvas component to draw the image and AI overlays
function CanvasViewer({ imageUrl, prediction }: { imageUrl: string, prediction?: PredictionResult }) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const image = new Image();
        image.src = imageUrl;
        image.onload = () => {
            // Calculate aspect ratio fit to canvas parent space
            const parent = canvas.parentElement;
            if (!parent) return;

            const maxWidth = parent.clientWidth;
            const maxHeight = parent.clientHeight;

            let width = image.width;
            let height = image.height;
            if (width > maxWidth) {
                height = (maxWidth / width) * height;
                width = maxWidth;
            }
            if (height > maxHeight) {
                width = (maxHeight / height) * width;
                height = maxHeight;
            }

            canvas.width = image.width;
            canvas.height = image.height;

            // We set style width/height to scale down via CSS but preserve native resolution for drawing coordinates
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            // Draw original image
            ctx.drawImage(image, 0, 0, image.width, image.height);

            // Draw predictions if available
            if (prediction) {
                const [xmin, ymin, xmax, ymax] = prediction.bounding_box;

                // Draw Bounding Box
                ctx.strokeStyle = "#3b82f6"; // Blue 500
                ctx.lineWidth = 4;
                ctx.strokeRect(xmin, ymin, xmax - xmin, ymax - ymin);

                // Draw label background
                ctx.fillStyle = "#3b82f6";
                const label = `${prediction.nerve_type} ${(prediction.confidence * 100).toFixed(0)}%`;
                ctx.font = "bold 24px sans-serif";
                const textMetrics = ctx.measureText(label);
                ctx.fillRect(xmin, ymin - 34, textMetrics.width + 16, 34);

                // Draw label text
                ctx.fillStyle = "#ffffff";
                ctx.fillText(label, xmin + 8, ymin - 8);

                // Draw Polygon Mask
                if (prediction.polygon_mask && prediction.polygon_mask.length > 0) {
                    ctx.beginPath();
                    ctx.moveTo(prediction.polygon_mask[0][0], prediction.polygon_mask[0][1]);
                    for (let i = 1; i < prediction.polygon_mask.length; i++) {
                        ctx.lineTo(prediction.polygon_mask[i][0], prediction.polygon_mask[i][1]);
                    }
                    ctx.closePath();

                    ctx.fillStyle = "rgba(14, 165, 233, 0.3)"; // Cyan 500 with opacity
                    ctx.fill();
                    ctx.strokeStyle = "#0ea5e9";
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
            }
        };
    }, [imageUrl, prediction]);

    return <canvas ref={canvasRef} className="max-w-full max-h-full object-contain" />;
}
