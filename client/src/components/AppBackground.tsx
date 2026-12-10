export function AppBackground() {
    return (
        <div className="app-bg" aria-hidden="true">
            <svg
                className="app-bg-svg"
                viewBox="0 0 1408 1120"
                xmlns="http://www.w3.org/2000/svg"
                preserveAspectRatio="xMidYMid slice"
            >
                <rect width="1408" height="1120" fill="#FDFBEC" />

                <g className="abg-drift-a">
                    <path
                        d="M940 -80C1100 -110 1300 -40 1410 120C1520 280 1500 500 1360 610C1210 730 1000 700 880 580C750 450 730 260 800 130C860 20 840 -50 940 -80Z"
                        fill="#F99894"
                        fillOpacity="0.92"
                    />
                    <path
                        d="M1080 40C1190 20 1320 90 1370 210C1420 330 1360 450 1240 490C1110 530 980 460 950 340C920 220 980 70 1080 40Z"
                        fill="#FBB4B1"
                        fillOpacity="0.55"
                    />
                </g>

                <g className="abg-drift-c">
                    <path
                        d="M420 360C600 250 860 240 1060 340C1260 440 1360 620 1280 790C1190 970 960 1040 740 980C520 920 340 800 300 620C260 460 280 450 420 360Z"
                        fill="#FBCBC2"
                        fillOpacity="0.38"
                    />
                    <path
                        d="M620 500C760 420 960 430 1080 520C1200 610 1220 760 1120 860C1010 960 830 960 700 870C570 780 520 620 620 500Z"
                        fill="#F99894"
                        fillOpacity="0.12"
                    />
                </g>

                <g className="abg-drift-b">
                    <path
                        d="M-100 580C120 520 340 590 500 720C660 850 780 980 860 1160L-100 1160Z"
                        fill="#FBCBC2"
                        fillOpacity="0.95"
                    />
                    <path
                        d="M-80 760C100 700 280 750 420 860C530 950 600 1050 660 1160L-80 1160Z"
                        fill="#FBB4B1"
                        fillOpacity="0.72"
                    />
                </g>

                <g className="abg-drift-d">
                    <path
                        d="M160 160C280 90 450 110 530 230C610 350 560 520 420 580C280 640 120 590 70 450C20 310 60 220 160 160Z"
                        fill="#C83A24"
                        fillOpacity="0.07"
                    />
                    <path
                        d="M1180 860C1260 820 1360 840 1400 930C1440 1020 1400 1120 1310 1150C1220 1180 1110 1140 1080 1050C1050 960 1100 900 1180 860Z"
                        fill="#C83A24"
                        fillOpacity="0.06"
                    />
                </g>

                <g className="abg-ribbon-a">
                    <path
                        d="M-60 300C160 220 340 380 560 320C780 260 900 120 1120 180C1280 220 1380 340 1500 300"
                        fill="none"
                        stroke="#F99894"
                        strokeOpacity="0.32"
                        strokeWidth="5"
                        strokeLinecap="round"
                    />
                    <path
                        d="M-40 330C170 255 350 410 570 350C790 290 910 150 1130 210C1290 255 1390 365 1510 330"
                        fill="none"
                        stroke="#C83A24"
                        strokeOpacity="0.12"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                    />
                </g>

                <g className="abg-ribbon-b">
                    <path
                        d="M-80 760C120 700 320 840 560 780C800 720 980 600 1180 660C1320 700 1400 800 1500 760"
                        fill="none"
                        stroke="#FBB4B1"
                        strokeOpacity="0.55"
                        strokeWidth="4"
                        strokeLinecap="round"
                    />
                    <path
                        d="M-60 790C140 730 340 870 580 810C820 750 1000 630 1200 690C1330 730 1410 830 1510 790"
                        fill="none"
                        stroke="#C83A24"
                        strokeOpacity="0.1"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </g>

                <g className="abg-ribbon-c">
                    <path
                        d="M620 -40C660 120 560 240 640 400C720 560 900 620 980 780C1060 940 1000 1060 1080 1180"
                        fill="none"
                        stroke="#FBCBC2"
                        strokeOpacity="0.7"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                    />
                    <path
                        d="M650 -40C690 130 590 250 670 410C750 570 930 630 1010 790C1090 950 1030 1070 1110 1180"
                        fill="none"
                        stroke="#F99894"
                        strokeOpacity="0.18"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </g>
            </svg>
            <div className="app-bg-noise" />
        </div>
    );
}

export default AppBackground;
