const transitDatabase = [
  {
    id: "anam-gangnam-subway",
    name: "안암역 ➔ 강남역 (지하철)",
    from: "안암역 (6호선)",
    to: "강남역 (2호선)",
    type: "subway",
    duration: 38,
    buffer: 8, // 도보 이동 버퍼 (분)
    path: "안암역(6호선) ➔ 신당역(2호선 내선순환 환승) ➔ 강남역 도착",
    schedule: {
      weekday: "23:42",
      weekend: "22:52"
    },
    recommendation: "신당역 2호선 환승 통로가 길어 환승 시간이 촉박할 수 있으니 빠른 걸음이 필요합니다."
  },
  {
    id: "anam-hongdae-subway",
    name: "안암역 ➔ 홍대입구역 (지하철)",
    from: "안암역 (6호선)",
    to: "홍대입구역 (2호선 / 공항철도)",
    type: "subway",
    duration: 35,
    buffer: 8,
    path: "안암역(6호선) ➔ 합정역(2호선 환승) ➔ 홍대입구역 도착",
    schedule: {
      weekday: "23:51",
      weekend: "23:01"
    },
    recommendation: "합정역에서 환승 시 계단 이동 속도가 관건입니다. 막차 시간이 지나면 합정역에서 하차하여 따릉이를 탈 수도 있습니다."
  },
  {
    id: "anam-jamsil-subway",
    name: "안암역 ➔ 잠실역 (지하철)",
    from: "안암역 (6호선)",
    to: "잠실역 (2호선 / 8호선)",
    type: "subway",
    duration: 32,
    buffer: 8,
    path: "안암역(6호선) ➔ 석계역(1호선 환승) ➔ 신설동역(2호선 지선 환승) ➔ 성수역(본선 환승) 또는 안암역 ➔ 약수역(3호선 환승) ➔ 교대역(2호선 환승) ➔ 잠실역 도착",
    schedule: {
      weekday: "23:28",
      weekend: "22:38"
    },
    recommendation: "환승 횟수가 2회 이상이므로 마지막 환승 노선인 2호선 막차 시간에 맞추려면 일찍 서둘러야 합니다."
  },
  {
    id: "anam-suwon-subway",
    name: "안암역 ➔ 수원역 (지하철 광역)",
    from: "안암역 (6호선)",
    to: "수원역 (1호선 / 수인분당선)",
    type: "subway",
    duration: 75,
    buffer: 8,
    path: "안암역(6호선) ➔ 동묘앞역(1호선 급행/일반 환승) ➔ 수원역 도착",
    schedule: {
      weekday: "22:50",
      weekend: "22:15"
    },
    recommendation: "경기 남부권 광역 막차는 끊기는 시간이 이릅니다. 1호선 수원행 막차를 타기 위해서는 22시 40분 전에는 안암역에서 탑승해야 합니다."
  },
  {
    id: "anam-ilsan-subway",
    name: "안암역 ➔ 대화역/일산 (지하철 광역)",
    from: "안암역 (6호선)",
    to: "대화역 (3호선)",
    type: "subway",
    duration: 65,
    buffer: 8,
    path: "안암역(6호선) ➔ 약수역(3호선 대화행 환승) ➔ 대화역 도착",
    schedule: {
      weekday: "23:08",
      weekend: "22:20"
    },
    recommendation: "3호선 일산 대화행 막차는 약수역 기준 23시 25분 경에 종료되므로 안암역에서 늦어도 23시 05분 전에는 출발해야 안전합니다."
  },
  {
    id: "anam-bundang-subway",
    name: "안암역 ➔ 정자역/분당 (지하철 광역)",
    from: "안암역 (6호선)",
    to: "정자역 (수인분당선 / 신분당선)",
    type: "subway",
    duration: 55,
    buffer: 8,
    path: "안암역(6호선) ➔ 약수역(3호선 환승) ➔ 신사역(신분당선 환승) ➔ 정자역 도착",
    schedule: {
      weekday: "23:15",
      weekend: "22:30"
    },
    recommendation: "신분당선 막차 시간은 비교적 넉넉하지만, 신사역까지 가는 3호선 연계 막차를 위해 23시 10분경 출발이 요구됩니다."
  },
  {
    id: "anam-sinchon-bus",
    name: "안암오거리 ➔ 신촌역 (273번 버스)",
    from: "안암오거리 버스정류장",
    to: "신촌역 (지하철 2호선 인근)",
    type: "bus",
    duration: 45,
    buffer: 5,
    path: "안암오거리 ➔ 보문역 ➔ 삼선교 ➔ 종로 ➔ 이대역 ➔ 신촌역 도착 (273번 단일)",
    schedule: {
      weekday: "23:45",
      weekend: "23:40"
    },
    recommendation: "대학생들의 최애 노선인 273번 버스는 배차가 비교적 잦으나 야간에는 교통 정체로 지연될 수 있습니다. 정류장까지 도보 5분이 필요합니다."
  },
  {
    id: "anamogeri-gangnam-bus",
    name: "안암오거리 ➔ 강남역 (144번 & 360번 버스 환승)",
    from: "안암오거리 버스정류장",
    to: "강남역",
    type: "bus",
    duration: 50,
    buffer: 5,
    path: "안암오거리(144번 탑승) ➔ 신사역 사거리 환승 ➔ 강남역(360번 등 환승) 도착",
    schedule: {
      weekday: "23:10",
      weekend: "23:00"
    },
    recommendation: "버스는 신사역 사거리 인근 한남대교 남단 교통 체증이 잦아 예정 시간보다 조금 더 일찍 정류장에 대기해야 합니다."
  }
];

// Expose globally for browser environment compatibility
if (typeof window !== 'undefined') {
  window.transitDatabase = transitDatabase;
}
