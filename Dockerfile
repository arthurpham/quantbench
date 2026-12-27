FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends g++ make libboost-dev && rm -rf /var/lib/apt/lists/*
WORKDIR /bench
COPY Makefile probe.cpp ./
COPY .cache/QuantLib/ql .cache/QuantLib/ql
RUN chmod -R a+rX /bench && make -j2 && rm .cache/QuantLib/ql/pricingengines/blackcalculator.cpp .cache/build/probe
USER 65534:65534
ENTRYPOINT ["sh","-ec","cp -r .cache/build /tmp/build && make -s BUILD=/tmp/build SRC=/submission.cpp >/dev/null || exit 40; /tmp/build/probe > /tmp/values && head -c 65536 /tmp/values"]
