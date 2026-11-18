import { useEffect, useRef } from "react";
import { configs } from "@server/configs";
import { AmbienceName, ChannelName, Event } from "@server/types";
import EventBus from "../game/EventBus";
import { loadVolume } from "../game/managers/Sound";

const FADE_IN = 4;
const FADE_OUT = 1;
const GAIN = 2;

type Ambience = {
  context: AudioContext;
  gain: GainNode;
  target: number;
  started: boolean;
};

const ramp = (ambience: Ambience, volume: number, duration: number) => {
  const { context, gain } = ambience;
  const now = context.currentTime;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setValueAtTime(gain.gain.value, now);
  gain.gain.linearRampToValueAtTime(volume, now + duration);
};

const level = (volume: Record<ChannelName, number>) =>
  Math.min(
    1,
    configs.sounds.ambience[AmbienceName.RAIN].volume * volume.ambience * GAIN,
  ) * volume.master;

export function useMenuAmbience(stopping: boolean) {
  const ref = useRef<Ambience | null>(null);
  const stoppingRef = useRef(stopping);
  stoppingRef.current = stopping;

  useEffect(() => {
    const context = new AudioContext();
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);

    const volume = loadVolume();
    const ambience: Ambience = {
      context,
      gain,
      target: level(volume),
      started: false,
    };
    ref.current = ambience;

    const onVolume = ({
      channel,
      value,
    }: {
      channel: ChannelName;
      value: number;
    }) => {
      if (channel !== ChannelName.AMBIENCE && channel !== ChannelName.MASTER)
        return;
      volume[channel] = value;
      ambience.target = level(volume);
      if (ambience.started && !stoppingRef.current)
        ramp(ambience, ambience.target, 0.1);
    };

    EventBus.on(Event.VOLUME_SET, onVolume);

    let source: AudioBufferSourceNode | null = null;
    let closed = false;

    const fadeIn = () => {
      if (closed) return;
      ambience.started = true;
      if (!stoppingRef.current) ramp(ambience, ambience.target, FADE_IN);
    };

    const unlock = () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      context.resume().then(fadeIn);
    };

    fetch("./assets/sounds/ambience/rain.ogg")
      .then((response) => response.arrayBuffer())
      .then((data) => context.decodeAudioData(data))
      .then((buffer) => {
        if (closed) return;
        source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();

        if (context.state === "running") return fadeIn();
        window.addEventListener("pointerdown", unlock);
        window.addEventListener("keydown", unlock);
      })
      .catch(() => {});

    return () => {
      closed = true;
      EventBus.off(Event.VOLUME_SET, onVolume);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      source?.stop();
      context.close();
      ref.current = null;
    };
  }, []);

  useEffect(() => {
    const ambience = ref.current;
    if (!ambience?.started) return;
    if (stopping) ramp(ambience, 0, FADE_OUT);
    else ramp(ambience, ambience.target, FADE_IN);
  }, [stopping]);
}
