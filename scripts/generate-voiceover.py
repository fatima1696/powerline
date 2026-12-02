import asyncio
import json
import os
import subprocess
import edge_tts

VOICE = "en-US-AndrewNeural"
FPS = 30
PADDING_SEC = 0.25

BEATS = [
    {
        "id": "hook",
        "scene": "hero_line",
        "hud": "HIGH-VOLTAGE TRANSMISSION",
        "text": "Some power lines have heavy dumbbells hanging on them.",
        "highlight": ["DUMBBELLS"]
    },
    {
        "id": "not_decoration",
        "scene": "hero_line",
        "hud": "AEOLIAN VIBRATION",
        "text": "They are not decoration.",
        "highlight": ["NOT", "DECORATION"]
    },
    {
        "id": "wind_vortex",
        "scene": "vortex_shedding",
        "hud": "VORTEX SHEDDING",
        "text": "A steady, gentle wind blows across a cable. Air swirls off its back, first on one side, then the other.",
        "highlight": ["SWIRLS", "ONE SIDE", "THE OTHER"]
    },
    {
        "id": "tiny_push",
        "scene": "vortex_shedding",
        "hud": "ALTERNATING LIFT",
        "text": "Each swirl gives the cable a tiny push. The cable starts to shake.",
        "highlight": ["TINY PUSH", "SHAKE"]
    },
    {
        "id": "fatigue",
        "scene": "strand_fatigue",
        "hud": "MILLIONS OF CYCLES",
        "text": "The movement is small, often less than the width of the cable. But it repeats millions of times. Slowly, the strands crack, mostly near the towers.",
        "highlight": ["MILLIONS", "CRACK", "TOWERS"]
    },
    {
        "id": "rigid_fail",
        "scene": "rigid_vs_stockbridge",
        "hud": "1920s ENGINEERING",
        "text": "Engineers tried clamping weights tight to the line. They did almost nothing. So how can a weight stop a vibration?",
        "highlight": ["ALMOST NOTHING", "STOP"]
    },
    {
        "id": "stockbridge_invent",
        "scene": "rigid_vs_stockbridge",
        "hud": "GEORGE STOCKBRIDGE · 1925",
        "text": "In the 1920s, George Stockbridge hung the weights on a short, flexible cable instead.",
        "highlight": ["STOCKBRIDGE", "FLEXIBLE CABLE"]
    },
    {
        "id": "out_of_phase",
        "scene": "damping_cutaway",
        "hud": "OUT-OF-PHASE DAMPING",
        "text": "When the line shakes, the weights swing out of step with it. That pushes back against the shaking.",
        "highlight": ["OUT OF STEP", "PUSHES BACK"]
    },
    {
        "id": "heat_dissipation",
        "scene": "damping_cutaway",
        "hud": "FRICTION → HEAT",
        "text": "The bending cable also turns the motion into heat.",
        "highlight": ["BENDING CABLE", "HEAT"]
    },
    {
        "id": "outro",
        "scene": "outro_line",
        "hud": "STOCKBRIDGE DAMPER",
        "text": "This device is called a Stockbridge damper. Next time you pass a power line, look for the dumbbells.",
        "highlight": ["STOCKBRIDGE DAMPER", "DUMBBELLS"]
    }
]

def get_duration(path: str) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", path
    ]).decode().strip()
    return float(out)

async def synth_beat(idx: int, beat: dict, out_dir: str):
    mp3_path = os.path.join(out_dir, f"beat_{idx:02d}.mp3")
    communicate = edge_tts.Communicate(
        beat["text"],
        voice=VOICE,
        rate="+4%",
        pitch="+0Hz"
    )
    await communicate.save(mp3_path)
    dur = get_duration(mp3_path)
    return mp3_path, dur

async def main():
    os.makedirs("public/audio", exist_ok=True)
    timeline = []
    cursor_frame = 0
    concat_list_path = "public/audio/concat.txt"

    with open(concat_list_path, "w") as f:
        for i, beat in enumerate(BEATS):
            mp3_path, raw_dur = await synth_beat(i, beat, "public/audio")
            padded_dur = raw_dur + PADDING_SEC
            duration_frames = max(30, round(padded_dur * FPS))

            padded_wav = f"public/audio/padded_{i:02d}.wav"
            subprocess.run([
                "ffmpeg", "-y", "-i", mp3_path,
                "-af", f"apad=pad_dur={PADDING_SEC}",
                "-t", f"{duration_frames / FPS:.4f}",
                "-ar", "44100", "-ac", "2", padded_wav
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

            f.write(f"file 'padded_{i:02d}.wav'\n")

            timeline.append({
                "id": beat["id"],
                "scene": beat["scene"],
                "hud": beat["hud"],
                "text": beat["text"],
                "highlight": beat["highlight"],
                "startFrame": cursor_frame,
                "durationFrames": duration_frames,
                "endFrame": cursor_frame + duration_frames
            })
            cursor_frame += duration_frames

    subprocess.run([
        "ffmpeg", "-y", "-f", "concat", "-safe", "0",
        "-i", concat_list_path,
        "-c:a", "libmp3lame", "-b:a", "192k",
        "public/narration.mp3"
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    manifest = {
        "fps": FPS,
        "totalFrames": cursor_frame,
        "beats": timeline
    }
    with open("public/script-timing.json", "w") as out:
        json.dump(manifest, out, indent=2)

    print(f"Generated narration: {cursor_frame} frames ({cursor_frame / FPS:.2f}s)")

if __name__ == "__main__":
    asyncio.run(main())
