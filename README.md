# 파인캔버스 미술 공모 찾기

작가들이 지원할 수 있는 미술 공모전·레지던시·지원사업·대관 공고를 지역과 장르로 찾아보는 무료 사이트입니다.

- 공개 주소: https://finecompany98-design.github.io/finecanvas-art/
- 정적 사이트(HTML/CSS/JS)이며 GitHub Pages로 서비스합니다.
- 공고 정보는 각 기관의 공식 공고에서 모은 요약이며, 지원 전에 원문 공고를 확인해 주세요.

파인캔버스 스마트스토어: https://smartstore.naver.com/finecanvas

## 복구 방법 (요약)

main 브랜치는 강제 푸시·삭제가 막혀 있습니다. 되돌릴 때는 되돌리는 새 커밋(revert)을 만듭니다. 배포마다 `deploy-YYYYMMDD-HHMM` 태그가 붙습니다.

- 잘못된 배포 하나만 되돌리기: `git revert --no-edit <커밋>` 후 `git push origin HEAD:main`
- 특정 배포 시점으로 복원: `git fetch --tags && git checkout deploy-20261215-1330 -- . && git commit -am "복원" && git push origin HEAD:main`
- 저장소가 사라졌을 때: 관리자 박스의 미러(git clone --mirror 백업)에서 `git push --mirror` 로 복원
- 박스 소스를 잃었을 때: 날짜별 스냅샷 tar.gz에서 복원

자세한 절차는 관리 폴더의 RECOVERY.md를 봅니다. 이 저장소는 자동 빌드 결과만 담고 있어 직접 고치지 마세요(구조 변경은 승인 절차를 거칩니다).
