'use client'

import { useState, useRef, useEffect } from 'react'

// 얼굴 부위 타입 정의
type FaceRegion = 'forehead' | 'leftEye' | 'rightEye' | 'nose' | 'leftCheek' | 'rightCheek' | 'mouth' | 'chin'

// 부위별 시술 옵션
const treatmentOptions: Record<FaceRegion, string[]> = {
  forehead: ['보톡스', '필러', '리프팅', '탄력 레이저'],
  leftEye: ['눈가 보톡스', '눈밑 필러', '다크서클 레이저', '눈꺼풀 리프팅'],
  rightEye: ['눈가 보톡스', '눈밑 필러', '다크서클 레이저', '눈꺼풀 리프팅'],
  nose: ['코 필러', '코 보톡스', '매부리코 교정', '콧볼 축소'],
  leftCheek: ['볼 필러', '리프팅', '탄력 레이저', '브이라인 시술'],
  rightCheek: ['볼 필러', '리프팅', '탄력 레이저', '브이라인 시술'],
  mouth: ['입술 필러', '입꼬리 보톡스', '인중 단축', '스마일 리프팅'],
  chin: ['턱 필러', '턱 보톡스', '이중턱 제거', '턱선 정리']
}

// 부위별 고정 색상 정의
const regionColors: Record<FaceRegion, string> = {
  forehead: 'rgba(147, 51, 234)',     // 보라색
  leftEye: 'rgba(59, 130, 246)',      // 파란색
  rightEye: 'rgba(59, 130, 246)',     // 파란색
  nose: 'rgba(34, 197, 94)',          // 초록색
  leftCheek: 'rgba(251, 146, 60)',    // 오렌지색
  rightCheek: 'rgba(251, 146, 60)',   // 오렌지색
  mouth: 'rgba(236, 72, 153)',        // 핑크색
  chin: 'rgba(168, 85, 247)'          // 연보라색
}

// 렌더링 순서 (뒤에서 앞으로)
const renderOrder: FaceRegion[] = [
  'forehead',
  'leftCheek',
  'rightCheek',
  'chin',
  'nose',
  'leftEye',
  'rightEye',
  'mouth'      // 가장 앞
]

// 디버그 모드
const DEBUG = false

// 영역 데이터 타입 정의
type RegionShape = 'rect' | 'ellipse' | 'circle' | 'polygon'

interface BaseRegion {
  shape: RegionShape
}

interface RectRegion extends BaseRegion {
  shape: 'rect'
  x: number
  y: number
  width: number
  height: number
}

interface EllipseRegion extends BaseRegion {
  shape: 'ellipse'
  cx: number
  cy: number
  rx: number
  ry: number
}

interface CircleRegion extends BaseRegion {
  shape: 'circle'
  cx: number
  cy: number
  r: number
}

interface PolygonRegion extends BaseRegion {
  shape: 'polygon'
  points: { x: number; y: number }[]
}

type RegionData = RectRegion | EllipseRegion | CircleRegion | PolygonRegion

type FaceRegions = Record<FaceRegion, RegionData>

export default function FaceMappingApp() {
  const [hoveredRegion, setHoveredRegion] = useState<FaceRegion | null>(null)
  const [showTreatmentModal, setShowTreatmentModal] = useState(false)
  const [selectedRegion, setSelectedRegion] = useState<FaceRegion | null>(null)
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 })
  const [faceRegions, setFaceRegions] = useState<FaceRegions | null>(null)
  
  const imageRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // 고정 좌표로 얼굴 영역 생성 (정밀 조정된 좌표)
  const createFixedRegions = (imageWidth: number, imageHeight: number): FaceRegions => {
    const w = imageWidth
    const h = imageHeight
    
    console.log('Creating fixed regions for image size:', w, 'x', h)
    
    return {
      // 이마: 더 위쪽으로 (헤어라인 바로 아래)
      forehead: {
        shape: 'rect',
        x: w * 0.3,
        y: h * 0.24,  // 높이만큼 아래로 내림 (0.12 + 0.12)
        width: w * 0.4,
        height: h * 0.12
      },
      
      // 왼쪽 눈: 크기 축소
      leftEye: {
        shape: 'ellipse',
        cx: w * 0.37,  // 중앙에 가깝게
        cy: h * 0.38,  // 아래로 조정
        rx: w * 0.06,  // 크기 축소
        ry: h * 0.03   // 크기 축소
      },
      
      // 오른쪽 눈: 크기 축소
      rightEye: {
        shape: 'ellipse',
        cx: w * 0.63,  // 중앙에 가깝게
        cy: h * 0.38,  // 아래로 조정
        rx: w * 0.06,  // 크기 축소
        ry: h * 0.03   // 크기 축소
      },
      
      // 코: 더 작고 정확하게
      nose: {
        shape: 'ellipse',
        cx: w * 0.5,
        cy: h * 0.50,  // 아래로 조정
        rx: w * 0.05,  // 크기 축소
        ry: h * 0.08   // 세로로 길게
      },
      
      // 왼쪽 볼: 위치와 크기 조정
      leftCheek: {
        shape: 'circle',
        cx: w * 0.32,  // 더 바깥쪽으로
        cy: h * 0.55,  // 아래로 조정
        r: w * 0.06    // 크기 축소
      },
      
      // 오른쪽 볼: 위치와 크기 조정
      rightCheek: {
        shape: 'circle',
        cx: w * 0.68,  // 더 바깥쪽으로
        cy: h * 0.55,  // 아래로 조정
        r: w * 0.06    // 크기 축소
      },
      
      // 입술: 크기 축소
      mouth: {
        shape: 'ellipse',
        cx: w * 0.5,
        cy: h * 0.71,  // 아래로 조정
        rx: w * 0.08,  // 크기 축소
        ry: h * 0.03   // 크기 축소
      },
      
      // 턱: 아래쪽만
      chin: {
        shape: 'ellipse',
        cx: w * 0.5,
        cy: h * 0.83,  // 아래로 조정
        rx: w * 0.10,  // 크기 축소
        ry: h * 0.05   // 크기 축소
      },
      
    }
  }

  // 이미지 로드 시 영역 생성
  useEffect(() => {
    if (imageRef.current) {
      const img = imageRef.current
      
      const handleImageLoad = () => {
        const regions = createFixedRegions(img.naturalWidth, img.naturalHeight)
        setFaceRegions(regions)
        setImageSize({ width: img.naturalWidth, height: img.naturalHeight })
        console.log('Regions created:', regions)
      }
      
      if (img.complete) {
        handleImageLoad()
      } else {
        img.onload = handleImageLoad
      }
    }
  }, [])

  // 투명도 계산 함수
  const getOpacity = (regionKey: FaceRegion) => {
    if (!hoveredRegion) return 0.15  // 기본 투명도
    if (regionKey === hoveredRegion) return 0.4  // 호버된 부위
    return 0.05  // 다른 부위는 더 투명하게
  }

  // SVG 요소 렌더링 함수
  const renderRegion = (regionKey: FaceRegion, region: RegionData) => {
    const isHovered = hoveredRegion === regionKey
    const opacity = getOpacity(regionKey)
    const color = regionColors[regionKey].replace(/\)$/, `, ${opacity})`)
    const strokeColor = isHovered ? regionColors[regionKey].replace(/\)$/, ', 0.6)') : 'transparent'

    const commonProps = {
      fill: color,
      stroke: strokeColor,
      strokeWidth: '2',
      style: { cursor: 'pointer', transition: 'all 0.3s ease' },
      onMouseEnter: () => handleRegionHover(regionKey),
      onMouseLeave: () => handleRegionHover(null),
      onClick: () => handleRegionClick(regionKey),
      onTouchStart: (e: React.TouchEvent) => {
        e.preventDefault()
        handleRegionHover(regionKey)
      },
      onTouchEnd: (e: React.TouchEvent) => {
        e.preventDefault()
        handleRegionClick(regionKey)
      }
    }

    if (region.shape === 'rect') {
      return (
        <rect
          key={regionKey}
          {...commonProps}
          x={region.x}
          y={region.y}
          width={region.width}
          height={region.height}
          rx="10"
        />
      )
    }
    
    if (region.shape === 'ellipse') {
      return (
        <ellipse
          key={regionKey}
          {...commonProps}
          cx={region.cx}
          cy={region.cy}
          rx={region.rx}
          ry={region.ry}
        />
      )
    }
    
    if (region.shape === 'circle') {
      return (
        <circle
          key={regionKey}
          {...commonProps}
          cx={region.cx}
          cy={region.cy}
          r={region.r}
        />
      )
    }
    

    return null
  }

  // 부위 클릭 핸들러
  const handleRegionClick = (region: FaceRegion) => {
    console.log('Region clicked:', region)
    setSelectedRegion(region)
    setShowTreatmentModal(true)
  }

  // 호버 핸들러
  const handleRegionHover = (region: FaceRegion | null) => {
    console.log('Region hovered:', region)
    setHoveredRegion(region)
  }

  // 모달 닫기
  const closeTreatmentModal = () => {
    setShowTreatmentModal(false)
    setSelectedRegion(null)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* 헤더 */}
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4">
            AI Face Mapping System
          </h1>
          <p className="text-gray-600 text-lg">고민이 되는 얼굴부위를 선택하세요</p>
        </div>


        <div className="grid lg:grid-cols-1 gap-8">
          {/* 얼굴 맵 */}
          <div className="bg-white rounded-2xl shadow-2xl p-6">
            <div className="mb-4 flex justify-between items-center">
              <h2 className="text-2xl font-semibold text-gray-800">Face Map</h2>
              <p className="text-sm text-gray-500">부위를 클릭하여 시술 옵션을 확인하세요</p>
            </div>

            <div ref={containerRef} className="relative bg-gray-50 rounded-xl overflow-hidden">
              <img
                ref={imageRef}
                src="/images/face.png"
                alt="Face model"
                className="w-full h-auto"
                crossOrigin="anonymous"
              />
              
              {/* SVG 오버레이 */}
              {faceRegions && (
                <svg
                  ref={svgRef}
                  className="absolute top-0 left-0 w-full h-full pointer-events-auto"
                  viewBox={`0 0 ${imageSize.width} ${imageSize.height}`}
                  style={{ isolation: 'isolate' }}
                >
                  {/* 순서대로 렌더링 (뒤에서 앞으로) */}
                  {renderOrder.map(regionKey => {
                    const region = faceRegions[regionKey]
                    if (!region) return null
                    return (
                      <g key={regionKey} style={{ isolation: 'isolate' }}>
                        {renderRegion(regionKey, region)}
                      </g>
                    )
                  })}
                  
                  {/* 디버그 모드: 부위 이름 표시 */}
                  {DEBUG && renderOrder.map(regionKey => {
                    const region = faceRegions[regionKey]
                    if (!region) return null
                    
                    let x, y
                    if (region.shape === 'rect') {
                      x = region.x + region.width / 2
                      y = region.y + region.height / 2
                    } else if (region.shape === 'circle' || region.shape === 'ellipse') {
                      x = region.cx
                      y = region.cy
                    } else if (region.shape === 'polygon') {
                      const bounds = region.points.reduce((acc, point) => ({
                        minX: Math.min(acc.minX, point.x),
                        maxX: Math.max(acc.maxX, point.x),
                        minY: Math.min(acc.minY, point.y),
                        maxY: Math.max(acc.maxY, point.y)
                      }), { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity })
                      x = (bounds.minX + bounds.maxX) / 2
                      y = (bounds.minY + bounds.maxY) / 2
                    }
                    
                    return (
                      <text
                        key={`label-${regionKey}`}
                        x={x}
                        y={y}
                        textAnchor="middle"
                        fontSize="12"
                        fill="black"
                        stroke="white"
                        strokeWidth="2"
                        style={{ paintOrder: 'stroke' }}
                      >
                        {regionKey}
                      </text>
                    )
                  })}
                </svg>
              )}

              {/* 호버시 부위 이름 표시 */}
              {hoveredRegion && (
                <div className="absolute top-4 left-4 bg-white px-3 py-1 rounded-full shadow-lg">
                  <span className="text-sm font-medium text-purple-600">
                    {hoveredRegion === 'forehead' && '이마'}
                    {hoveredRegion === 'leftEye' && '왼쪽 눈가'}
                    {hoveredRegion === 'rightEye' && '오른쪽 눈가'}
                    {hoveredRegion === 'nose' && '코'}
                    {hoveredRegion === 'leftCheek' && '왼쪽 볼'}
                    {hoveredRegion === 'rightCheek' && '오른쪽 볼'}
                    {hoveredRegion === 'mouth' && '입술'}
                    {hoveredRegion === 'chin' && '턱'}
                  </span>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* 시술 옵션 모달 */}
        {showTreatmentModal && selectedRegion && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={closeTreatmentModal}>
            <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full mx-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-semibold text-gray-800">
                  {selectedRegion === 'forehead' ? '이마' :
                   selectedRegion === 'leftEye' ? '왼쪽 눈가' :
                   selectedRegion === 'rightEye' ? '오른쪽 눈가' :
                   selectedRegion === 'nose' ? '코' :
                   selectedRegion === 'leftCheek' ? '왼쪽 볼' :
                   selectedRegion === 'rightCheek' ? '오른쪽 볼' :
                   selectedRegion === 'mouth' ? '입술' :
                   selectedRegion === 'chin' ? '턱' : ''} 시술 옵션
                </h3>
                <button
                  onClick={closeTreatmentModal}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
              
              <div className="grid grid-cols-1 gap-3">
                {treatmentOptions[selectedRegion].map((treatment: string, index: number) => (
                  <div
                    key={index}
                    className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg hover:shadow-md transition-all duration-200 cursor-pointer border border-transparent hover:border-purple-200"
                  >
                    <span className="font-medium text-gray-700">{treatment}</span>
                  </div>
                ))}
              </div>
              
              <button 
                className="w-full mt-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-medium hover:shadow-lg transition-all duration-200"
                onClick={closeTreatmentModal}
              >
                상담 예약하기
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}