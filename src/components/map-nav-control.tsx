'use client';

import { useState } from 'react';
import { Navigation, Eraser, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Input } from './ui/input';

type LatLngLiteral = { lat: number; lng: number };

interface MapNavControlProps {
  onNavigate: (coords: LatLngLiteral) => void;
}

type Step = 'area' | 'num' | 'ab1' | 'ab2' | 't' | 'u' | 'v' | 'w' | 'complete';

const initialPowerCodeState = {
  area: '',
  num: '',
  ab1: '',
  ab2: '',
  t: '',
  u: '',
  v: '',
  w: '',
};

function powerCodeToWGS84(code: typeof initialPowerCodeState): LatLngLiteral | null {
  const zoneOrigin: { [key: string]: [number, number] } = {
    A: [170000, 2750000], B: [250000, 2750000], C: [330000, 2750000],
    D: [170000, 2700000], E: [250000, 2700000], F: [330000, 2700000],
    G: [170000, 2650000], H: [250000, 2650000], J: [90000, 2600000],
    K: [170000, 2600000], L: [250000, 2600000], M: [90000, 2550000],
    N: [170000, 2550000], O: [250000, 2550000], P: [90000, 2500000],
    Q: [170000, 2500000], R: [250000, 2500000], T: [170000, 2450000],
    U: [250000, 2450000], V: [170000, 2400000], W: [250000, 2400000],
  };

  const codeToParse = `${code.area}${code.num}${code.ab1}${code.ab2}${code.t}${code.u}${code.v}${code.w}`;
  const match = codeToParse.match(/^([A-Z])(\d{4})([A-H]{2})(\d)(\d)(\d)?(\d)?$/);
  
  if (!match) return null;

  const [, area, num, ab, tStr, uStr, vStr, wStr] = match;
  if (!(area in zoneOrigin)) return null;

  const pp = parseInt(num.substring(0, 2), 10);
  const qq = parseInt(num.substring(2, 4), 10);
  const r = ab[0].charCodeAt(0) - 'A'.charCodeAt(0) + 1;
  const s = ab[1].charCodeAt(0) - 'A'.charCodeAt(0) + 1;
  const t = parseInt(tStr, 10);
  const u = parseInt(uStr, 10);
  const v = vStr ? parseInt(vStr, 10) : 0;
  const w = wStr ? parseInt(wStr, 10) : 0;
  
  const [x0, y0] = zoneOrigin[area];
  const x67 = x0 + 800 * pp + 100 * (r - 1) + 10 * t + v;
  const y67 = y0 + 500 * qq + 100 * (s - 1) + 10 * u + w;

  const x97 = x67 + 827.8;
  const y97 = y67 - 205.12;

  const a = 6378137.0;
  const f = 1 / 298.257222101;
  const k0 = 0.9999;
  const dx = 250000;
  const e = Math.sqrt(2 * f - f ** 2);

  const x = x97 - dx;
  const y = y97;
  const M = y / k0;
  const mu = M / (a * (1 - e**2/4 - 3*e**4/64 - 5*e**6/256));

  const e1 = (1 - Math.sqrt(1 - e**2)) / (1 + Math.sqrt(1 - e**2));
  const J1 = 3 * e1 / 2 - 27 * e1**3 / 32;
  const J2 = 21 * e1**2 / 16 - 55 * e1**4 / 32;
  const J3 = 151 * e1**3 / 96;
  const J4 = 1097 * e1**4 / 512;

  const fp = mu + J1 * Math.sin(2 * mu) + J2 * Math.sin(4 * mu) + J3 * Math.sin(6 * mu) + J4 * Math.sin(8 * mu);

  const e2_sq = e**2 / (1 - e**2);
  const C1 = e2_sq * Math.cos(fp)**2;
  const T1 = Math.tan(fp)**2;
  const R1 = a * (1 - e**2) / ((1 - e**2 * Math.sin(fp)**2)**1.5);
  const N1 = a / Math.sqrt(1 - e**2 * Math.sin(fp)**2);
  const D = x / (N1 * k0);

  let lat_rad = fp - (N1 * Math.tan(fp) / R1) * (D**2 / 2 - (5 + 3*T1 + 10*C1 - 4*C1**2 - 9*e2_sq) * D**6 / 24 +
         (61 + 90*T1 + 298*C1 + 45*T1**2 - 3*C1**2 - 252*e2_sq) * D**6 / 720);
  let lon_rad = (121 * Math.PI / 180) + (D - (1 + 2*T1 + C1) * D**3 / 6 +
         (5 - 2*C1 + 28*T1 - 3*C1**2 + 8*e2_sq + 24*T1**2) * D**5 / 120) / Math.cos(fp);

  return { lat: lat_rad * (180 / Math.PI), lng: lon_rad * (180 / Math.PI) };
}

const areaOptions = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'T', 'U', 'V', 'W'];
const abOptions = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const numOptions = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

export default function MapNavControl({ onNavigate }: MapNavControlProps) {
  const { toast } = useToast();
  const [step, setStep] = useState<Step>('area');
  const [powerCode, setPowerCode] = useState(initialPowerCodeState);

  const handleValueClick = (part: keyof typeof powerCode, value: string) => {
    const newPowerCode = { ...powerCode, [part]: powerCode[part] + value };
    setPowerCode(newPowerCode);

    switch(part) {
        case 'area': setStep('num'); break;
        case 'num': if (newPowerCode.num.length === 4) setStep('ab1'); break;
        case 'ab1': setStep('ab2'); break;
        case 'ab2': setStep('t'); break;
        case 't': setStep('u'); break;
        case 'u': setStep('v'); break;
        case 'v': setStep('w'); break;
        case 'w': setStep('complete'); break;
    }
  };
  
  const handleBackspace = () => {
    if (step === 'w' && powerCode.w.length > 0) {
      setPowerCode({ ...powerCode, w: powerCode.w.slice(0, -1) });
      setStep('w');
    } else if (step === 'complete' || step === 'w') {
      setPowerCode({ ...powerCode, w: '' });
      setStep('v');
    } else if (step === 'v' && powerCode.v.length > 0) {
        setPowerCode({ ...powerCode, v: powerCode.v.slice(0, -1) });
        setStep('v');
    } else if (step === 'complete' || step === 'v') {
      setPowerCode({ ...powerCode, v: '' });
      setStep('u');
    } else if (step === 'u') {
      setPowerCode({ ...powerCode, u: '' });
      setStep('t');
    } else if (step === 't') {
      setPowerCode({ ...powerCode, t: '' });
      setStep('ab2');
    } else if (step === 'ab2') {
      setPowerCode({ ...powerCode, ab2: '' });
      setStep('ab1');
    } else if (step === 'ab1') {
      setPowerCode({ ...powerCode, ab1: '' });
      setStep('num');
    } else if (step === 'num' && powerCode.num.length > 0) {
      setPowerCode({ ...powerCode, num: powerCode.num.slice(0, -1) });
      setStep('num');
    } else if (step === 'num' && powerCode.num.length === 0) {
      setPowerCode({ ...powerCode, area: '' });
      setStep('area');
    }
  };

  const getFullCode = () => {
    return `${powerCode.area}${powerCode.num}${powerCode.ab1}${powerCode.ab2}${powerCode.t}${powerCode.u}${powerCode.v}${powerCode.w}`;
  };
  
  const resetForm = () => {
    setPowerCode(initialPowerCodeState);
    setStep('area');
  };

  function onSubmit() {
    try {
      const fullCode = getFullCode();
      const coords = powerCodeToWGS84(powerCode);
      if (!coords) {
        throw new Error("圖號座標格式無效。");
      }
      const description = `正在為 ${fullCode} 打開 Google 地圖座標。`;
      onNavigate(coords);
      toast({
        title: '重新導向中...',
        description,
      });
      resetForm();
    } catch (error) {
      const message = error instanceof Error ? error.message : "發生未知錯誤";
      toast({
        variant: "destructive",
        title: '錯誤',
        description: message,
      });
    }
  }

  const renderButtons = () => {
    switch(step) {
      case 'area':
        return { title: "選擇地區", options: areaOptions, handler: (v: string) => handleValueClick('area', v), layout: 'grid-cols-5' };
      case 'num':
        return { title: `選擇號碼 (${powerCode.num.length}/4)`, options: numOptions, handler: (v: string) => handleValueClick('num', v), layout: 'grid-cols-3' };
      case 'ab1':
        return { title: "選擇第一個字母", options: abOptions, handler: (v: string) => handleValueClick('ab1', v), layout: 'grid-cols-4' };
      case 'ab2':
        return { title: "選擇第二個字母", options: abOptions, handler: (v: string) => handleValueClick('ab2', v), layout: 'grid-cols-4' };
      case 't':
        return { title: "選擇 T", options: numOptions, handler: (v: string) => handleValueClick('t', v), layout: 'grid-cols-3' };
      case 'u':
        return { title: "選擇 U", options: numOptions, handler: (v: string) => handleValueClick('u', v), layout: 'grid-cols-3' };
      case 'v':
        return { title: "選擇 V (可選)", options: numOptions, handler: (v: string) => handleValueClick('v', v), layout: 'grid-cols-3' };
      case 'w':
        return { title: "選擇 W (可選)", options: numOptions, handler: (v: string) => handleValueClick('w', v), layout: 'grid-cols-3' };
      default:
        return null;
    }
  };
  
  const currentStep = renderButtons();
  const isNavigationDisabled = getFullCode().length < 8;
  const showBackspace = step !== 'area';

  return (
    <Card className="flex h-full w-full flex-col bg-transparent sm:bg-card sm:border-0 border-0 shadow-none">
      <CardHeader>
        <CardTitle className="font-headline text-2xl">地圖導航</CardTitle>
        <CardDescription>輸入圖號座標以開始導航。</CardDescription>
      </CardHeader>
      <CardContent className="flex-grow">
        <div className='mb-4'>
            <Input 
                readOnly 
                value={getFullCode()} 
                placeholder="您的圖號座標將顯示在此處"
                className="text-center font-mono text-lg h-12"
            />
        </div>
        {currentStep && (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-center font-medium flex-grow">{currentStep.title}</h3>
              {showBackspace && <Button variant="ghost" size="icon" onClick={handleBackspace}><Eraser/></Button>}
            </div>
            <div className={`grid gap-2 ${currentStep.layout}`}>
              {currentStep.options.map(option => (
                <Button key={option} size="lg" className="h-14 text-lg" variant="outline" onClick={() => currentStep.handler(option)}>
                  {option}
                </Button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col items-stretch gap-3">
        <Button onClick={onSubmit} disabled={isNavigationDisabled}>
          <Navigation className="mr-2 h-4 w-4" />
          導航
        </Button>
        <Button onClick={resetForm} variant="ghost" size="sm">
          <RotateCcw className="mr-2 h-4 w-4" />
          重設
        </Button>
      </CardFooter>
    </Card>
  );
}
